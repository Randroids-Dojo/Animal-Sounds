"use strict";

// Run against the local static server (or pass a deployed URL). Plays the
// Pets group's play scenes (Puppy, Turtle, Kittens, Horse) with real touches and
// checks what a child would see and hear.
// - layout: each scene fits phones (down to 320 px), the tablet and both
//   sideways, clear of the grip band, with the animals on the stage and
//   the Feed button big enough to touch; nothing scrolls.
// - puppy: a tap makes it hop and yip; stroking makes it roll over, and it
//   gets up after; a thrown ball is chased and brought back; a tap kicks
//   the ball; Feed fills the bowl and it eats it all; an empty bowl gets a
//   sniff, a whine and a glowing Feed button; a tap on the grass sends it
//   there and a resting finger leads it; left alone, it fetches the ball.
// - doghouse: pulled up and carried, or sent by a tap on the house, the puppy
//   goes in and peeks out of the door; a tap on its face or the house, or a
//   drag, lets it out; a rub still pets it and a wobbly tap still talks; a
//   lost touch puts it back; dinner, the ball, the hose, Bath, Bones and the
//   grass call it out; a turn of the screen or another tab leaves it in; and
//   on every screen the doorway is clear of the game's button and the bubble.
// - turtle: it peeks out on arrival; a tap hides it and it comes out again,
//   however much it is tapped; a stroke on its shell makes it stretch up
//   happily; Feed drops a leaf it walks to and eats in five bites; a tap on
//   the grass and a resting finger lead it; left alone, it wanders.
// - swim: a tap on the pond (or, now and then, being left alone) sends the
//   turtle down to the water: it wades in a step at a time, paddles with its
//   head and shell out, goes right under for at least four seconds with
//   bubbles coming up and climbs out onto the grass. Every frame in the
//   water is watched: under the water's top it is tinted (none of its
//   open-air colours), nothing of it shows past the pond's edge or under a
//   lily pad, and no steps are heard. Feed or a tap on it brings it up;
//   leaving the tab or the dim puts it back on the grass. On a phone too.
// - frog: a little frog sits on a lily pad in the turtle's pond; a tap makes
//   it puff its throat with a ribbit and hop to another pad (a tap in the
//   air does nothing more, and the turtle stays put); left alone, it hops by
//   itself without a ribbit; leaving the tab mid-hop lands it.
// - kittens: three kittens drink; a tap makes one mew and go back; a full
//   kitten yawns and curls up asleep with "z"s, and wakes when tapped or on
//   its own; stroking the mother purrs until the hand stops; with all three
//   asleep she dozes, and a tap wakes her with a trill.
// - yarn: dragging the ball of yarn, or the end of its loose string,
//   dangles it from the finger on its thread; the kittens leap out of the bed onto the floor, follow it and
//   bat it (it swings away); let go, it drops and rolls, one pounces and
//   catches it with a mew, and they leap back to their mother; a fling
//   sends it flying, a tap rolls it out; Peekaboo leaves it be; leaving
//   the tab mid-dangle puts everything back.
// - leaps: every frame of the kittens going out to play (Yarn), into and
//   out of the Peekaboo baskets and after a dangled ball is watched, on the
//   tablet and on a phone with grown kittens: nothing in the bed is drawn
//   below its front rim, nothing in a basket below its rim, and a kitten on
//   the floor stands in front of the bed, not in its rim.
// - care: like the goldfish, each pet's needs show in a bubble with the
//   button that helps breathing: a new pet is hungry and Feed fills it;
//   the puppy's mud brings Bath (a tub, then a shake), the turtle's chill
//   brings Sun (it basks on the stone), the kittens' wish to play brings Yarn;
//   stroking scrubs the turtle's moss and brushes the mother's fluff; the
//   puppy's wish to play lights Bones and a fetch eases it. A tap says how it
//   is in Randy's voice, and a tap while it talks says nothing more. Each is
//   saved: a reload brings it back with its best score, hours away make it
//   hungrier, and it grows bigger with care.
// - horse: feed, brush and stroke, cover with bedding before scooping,
//   reload a covered pile, drag the fork, steer to stars and end a ride.
// - horse-sleep: put to bed by the button, asleep on every screen, woken by
//   a tap, by Wake and by Feed, stroked and cleaned around without waking, and
//   asleep by itself when left alone.
// - trail: drink, jump, run the course and come home thirsty
// - layers: the trough hides the horse's legs but not its drinking muzzle,
//   and all five bites of cat food stay inside the bowl.
// - barn: both pigs, shearing, the other animals and a rain shower
// - stalls: carry or invite the animals in, look inside, let one or all out
// - hay: the Hay button is there only while the cow is in the barn, and the
//   stage keeps its size on every screen; hay tossed to its window, or inside
//   dragged or tapped from the bales, is eaten in five bites with a munch
//   each, a moo and hearts; a miss or a lost touch goes back to the bales, a
//   second finger gets none, and letting the cow out or singing ends the meal.
// - song: sustained notes, word timing, verse choice, interruption and replay
// - horse-fit: clean a full stall and ride a grown horse on small screens
//   and the kiosk, turning the screen mid-ride.
// - games: Bones, Flies, Peekaboo and Ride start with their line, hide the care
//   buttons and show the score; a catch counts aloud; a miss (for Bones, a
//   while with no digging) ends with the score, the best and its star,
//   saved and on the game's badge; leaving mid-game ends it quietly.
// - bones: each tap on the bone is a dig that brings it up a step, with
//   earth and a scoop, and sends the puppy over to dig; left alone it stays
//   as dug, never sinking, and a ring shows where to dig; a rub digs too;
//   the third bone takes a dig more; the game ends 7 s after the last dig.
// - bone-spots: twelve bones in a row on a tablet, a phone and a sideways
//   phone come up all over the yard (in every quarter, near both sides, the
//   back and the front), each well away from the last, never on the bowl
//   or under the puppy.
// - bowl: the food sits in the bowl at every kibble count on every screen:
//   nothing over its front rim or sides, a full bowl filled and heaped over
//   the rim, under two thirds full down in the bowl, less with every bite,
//   and the bowl's inside showing as it empties.
// - poop: the poops that came while no one was here are on the grass at
//   once (spread out, clear of the bowl, a yardful at most); a meal brings
//   one, squatted for and left behind the puppy; the scooper, dragged or
//   sent by taps, scoops three at most and tips them into the can; its load
//   survives a reload and a tip finishes on leaving; nothing cut off or in
//   the game's way on any screen.
// - markings: close-ups of the puppy (standing, sitting, on its back), the
//   mother cat, a kitten (sitting, drinking, asleep), the turtle and the
//   frog (sitting, leaping): every patch of a marking colour (spots, socks,
//   bibs, white paws, pale bellies) is irregular, not a plain oval stuck on,
//   and none is filled as one plain oval (big shapes partly hidden under a
//   leg or an ear can look uneven while still being an oval, so the drawing
//   itself is watched); the puppy's upturned soles and a batting kitten's
//   paw show pads.
// - hose: the puppy's dirt is drawn a little more at every level (paws
//   first, its face last) and running about makes it muddier; Hose brings a
//   nozzle up and stays pressed in; a finger on the stage sprays water there
//   at once (the newest finger aims it, a tap squirts, a palm does nothing);
//   the puppy comes and leaps back and forth through the water, puddles
//   form, water on it washes the mud off with muddy drips, and when the
//   water stops it shakes; the stream is drawn only while it runs; unused
//   for eight seconds, or on Hose, Feed, Bath, Bones or the dim, it is put
//   away.
// - hose-fit: Feed, Hose and Bath fit every screen, and the water reaches
//   every part of the stage with nothing cut off.
// - winter: as the app is now, with SNOW on and CHRISTMAS off (festive.js):
//   it snows in all six tabs, and there is no Santa, tree, light, hat, present
//   or stocking in any, nor are his picture and bells ever asked for.
// - festive (with CHRISTMAS switched on, as gifts is):
//   snow falls in all six tabs and every one has a lit Christmas tree;
//   Santa flies by on his own, ringing, and his greeting can be read in full
//   on every screen; touches go through him to the pets; he waits for a game
//   or the song and leaves when one starts; leaving the tab stops the snow,
//   the lights, Santa and his bells; with reduced motion nothing travels.
// - gifts: on every screen each of the four presents under every tree (all
//   six tabs, and the one outside the barn's doors) opens with one tap: a
//   different toy each, in full on the stage, named by its recording; a tap
//   on a toy names it again; half a minute later a new present is there with
//   another toy; an animal in front keeps its touch, and so does a game;
//   leaving in the middle leaves the toy out; with reduced motion nothing
//   flies. The kittens' stockings too: a treat pops up clear of the game's
//   button, peeks out of the stocking, and half a minute later it is full.
// - fingers: a palm on an animal does nothing; the grip band does nothing.
// - life: leaving the tab or dimming stops the loop and the purr; coming
//   back starts it again.
// - recordings: every clip in audio/pets/ loads; a yip, a mew, the ribbit
//   and the purr play the recordings, the purr loops and stops when the tab
//   is left.
// - art: nothing drawn is cut off by its canvas, in any pose (the puppy's
//   and the frog's poses are all drawn in a sweep on each screen).
// - paint: the still parts are drawn once, and the animals only when they
//   change. A busy puppy (fetching its ball by itself) and turtle (going to
//   a leaf and eating it) still move every frame, but are drawn about twenty times a
//   second at most; with that limit taken out, the same scenes must break
//   the check.
// ONLY=layout,puppy,doghouse,turtle,swim,frog,kittens,yarn,leaps,horse,horse-fit,horse-sleep,trail,layers,barn,stalls,hay,song,care,games,bones,bone-spots,bowl,markings,hose,hose-fit,winter,festive,gifts,fingers,life,recordings,paint runs some
// parts; the art checks run inside the others.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const assert = require("node:assert/strict");
const PetCare = require("../pet-care.js");

const BASE = process.argv[2] || "http://127.0.0.1:8642";
const BAND = 48;
const TABLET = { label: "tablet", width: 800, height: 1340 };
const PHONE = { label: "phone", width: 412, height: 800 };
const VIEWPORTS = [
  PHONE,
  { label: "small phone", width: 360, height: 740 },
  { label: "tiny phone", width: 320, height: 568 },
  TABLET,
  { label: "tablet sideways", width: 1340, height: 800 },
  { label: "phone sideways", width: 800, height: 412 },
  { label: "tiny phone sideways", width: 568, height: 320 },
];
const PETS = ["puppy", "turtle", "kittens", "horse"];
const ONLY = (process.env.ONLY || "").split(",").filter(Boolean);
const runs = (part) => !ONLY.length || ONLY.includes(part);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const lerp = (a, b, t) => a + (b - a) * t;
// The log keeps the last 40 notes: the ones made since `mark` (a count of
// notes from an earlier look).
const since = (state, mark) => state.log.slice(Math.max(0, state.log.length - (state.notes - mark)));

async function openPets(browser, viewport = TABLET, pet = "puppy", setup = null) {
  const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, hasTouch: true });
  await setup?.(context);
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(BASE);
  await page.locator(".tile").first().waitFor();
  await page.waitForFunction(() => typeof petBoards === "object" && petBoards.puppy);
  // Every sound the pets make, by name, in order.
  await page.evaluate(() => {
    window.petSoundLog = [];
    Object.entries(petSounds).forEach(([pet, set]) => {
      Object.keys(set).forEach((name) => {
        const play = set[name];
        set[name] = (...args) => {
          // Santa's bells come and go in their own time (see festive).
          if (set !== petSounds.festive || name !== "jingle") window.petSoundLog.push([`${pet}.${name}`, ...args].join(" "));
          return play(...args);
        };
      });
    });
  });

  // Every spoken line, by its recording.
  const spySpeech = () => page.evaluate(() => {
    window.spokenLog = [];
    const real = speak;
    speak = (text, options = {}) => {
      window.spokenLog.push(options.audioPath || text);
      return real(text, options);
    };
  });
  await spySpeech();
  const spoken = () => page.evaluate(() => window.spokenLog.slice());

  const down = new Map();
  const send = (type, points) => cdp.send("Input.dispatchTouchEvent", {
    type,
    touchPoints: points.map((point) => ({ radiusX: 8, radiusY: 8, force: 1, ...point })),
  });
  const press = async (id, point, extra = {}) => {
    down.set(id, { ...point, id, ...extra });
    await send("touchStart", [...down.values()]);
  };
  const shift = async (id, point) => {
    down.set(id, { ...down.get(id), ...point });
    await send("touchMove", [...down.values()]);
  };
  const lift = async (id) => {
    const point = down.get(id);
    down.delete(id);
    await send("touchEnd", [point]);
  };
  const line = (from, to, steps) => Array.from({ length: steps }, (_, i) => ({
    x: from.x + (to.x - from.x) * (i + 1) / steps,
    y: from.y + (to.y - from.y) * (i + 1) / steps,
  }));
  const glide = async (id, points, gap = 16) => {
    for (const point of points) {
      await shift(id, point);
      await wait(gap);
    }
  };
  const tap = async (point, id = 7, extra = {}) => {
    await press(id, point, extra);
    await wait(50);
    await lift(id);
    await wait(60);
  };
  const tapButton = async (selector, id = 9) => {
    const box = await page.locator(selector).boundingBox();
    await tap({ x: box.x + box.width / 2, y: box.y + box.height / 2 }, id);
  };
  const current = () => page.evaluate(() => document.body.dataset.page);
  const debug = (which) => page.evaluate((name) => petBoards[name || document.body.dataset.page].debug(), which);
  const until = async (label, test, timeout = 4000) => {
    const started = Date.now();
    for (;;) {
      const value = await debug();
      if (test(value)) return value;
      if (Date.now() - started > timeout) {
        throw new Error(`${label}: ${JSON.stringify({ ...value, geo: undefined, log: value.log?.slice(-10) })}`);
      }
      await wait(40);
    }
  };
  const sounds = () => page.evaluate(() => window.petSoundLog.slice());
  const clearSounds = () => page.evaluate(() => { window.petSoundLog.length = 0; });
  // A point on the stage, on screen.
  const at = (state, x, y) => ({ x: state.origin.left + x, y: state.origin.top + y });
  const open = async (name) => {
    if (await current() === name) return;
    const group = await page.locator(`[data-page-target="${name}"]`).evaluate((tab) => tab.closest(".page-tab-row").dataset.group);
    if (await page.locator(`[data-group-target="${group}"]`).getAttribute("aria-pressed") !== "true") {
      await page.locator(`[data-group-target="${group}"]`).tap();
    }
    if (await current() !== name) await page.locator(`[data-page-target="${name}"]`).tap();
    // A couple of frames, so everything is in place.
    await page.waitForFunction((page) => petBoards[page]?.active && petBoards[page].debug().frames > 2, name);
  };
  const wake = async () => {
    if (await page.locator("#idle-dim").isVisible()) await page.locator("#idle-dim").tap();
    await page.waitForFunction(() => document.getElementById("idle-dim").hidden);
  };
  await wake();
  await open(pet);
  // Nothing drawn reaches the edge of its canvas.
  const art = (label) => page.evaluate((what) => {
    const cut = [];
    document.querySelectorAll(`#${document.body.dataset.page}-screen .pet-sprite`).forEach((canvas) => {
      if (canvas.hidden || !canvas.width) return;
      const ctx = canvas.getContext("2d");
      const { width, height } = canvas;
      const edges = {
        top: ctx.getImageData(0, 0, width, 1), bottom: ctx.getImageData(0, height - 1, width, 1),
        left: ctx.getImageData(0, 0, 1, height), right: ctx.getImageData(width - 1, 0, 1, height),
      };
      const inked = Object.entries(edges).map(([side, edge]) => {
        const at = [];
        for (let index = 3; index < edge.data.length; index += 4) if (edge.data[index] > 24) at.push((index - 3) / 4);
        return [side, at];
      }).filter(([, at]) => at.length);
      if (inked.length) cut.push(`${canvas.className} ${canvas.width}x${canvas.height} (${inked.map(([side, at]) => `${side} ${at.length} px at ${at.slice(0, 4).join(" ")}`).join(", ")})`);
    });
    if (!cut.length) return null;
    const state = petBoards[document.body.dataset.page].debug();
    return `${what}: ${cut.join(", ")} ${JSON.stringify({ state: state.state, puppy: state.puppy, turtle: state.turtle, kittens: state.kittens?.map((kitten) => kitten.state) })}`;
  }, label);
  const assertArt = async (label) => {
    const cut = await art(label);
    assert.equal(cut, null, `nothing cut off: ${cut}`);
  };
  return { context, page, errors, press, shift, lift, glide, line, tap, tapButton, debug, until, sounds, clearSounds, at, open, wake, assertArt, spoken, spySpeech };
}

// The app with Christmas switched on, so what is put away still works when it
// comes out again.
function openAtChristmas(browser, viewport, pet) {
  return openPets(browser, viewport, pet, (context) => context.route("**/festive.js", async (route) => {
    const response = await route.fetch();
    const code = await response.text();
    assert.match(code, /const CHRISTMAS = (true|false);/);
    await route.fulfill({ response, body: code.replace("const CHRISTMAS = false;", "const CHRISTMAS = true;") });
  }));
}

function center(rect) {
  return { x: rect.x, y: rect.y };
}

async function checkLayout(browser) {
  for (const viewport of VIEWPORTS) {
    const t = await openPets(browser, viewport, "puppy");
    for (const pet of [...PETS, "barn"]) {
      await t.open(pet);
      await wait(pet === "turtle" ? 2200 : 400);
      const facts = await t.page.evaluate((name) => {
        const screen = document.getElementById(`${name}-screen`);
        const stage = screen.querySelector(".pet-stage").getBoundingClientRect();
        const button = screen.querySelector(".pet-button")?.getBoundingClientRect() || null;
        return {
          stage: { left: stage.left, top: stage.top, right: stage.right, bottom: stage.bottom, width: stage.width, height: stage.height },
          button: button && { left: button.left, top: button.top, right: button.right, bottom: button.bottom, width: button.width, height: button.height },
          scroll: document.scrollingElement.scrollHeight - innerHeight,
          sideways: document.documentElement.scrollWidth - innerWidth,
          header: document.querySelector(".topbar").getBoundingClientRect().bottom,
        };
      }, pet);
      const label = `${viewport.label} ${pet}`;
      const { width: W, height: H } = viewport;
      assert.ok(facts.scroll <= 1 && facts.sideways <= 1, `${label}: nothing scrolls (${facts.scroll}, ${facts.sideways})`);
      assert.ok(facts.stage.left >= BAND - 1 && facts.stage.right <= W - BAND + 1 && facts.stage.bottom <= H - BAND + 1, `${label}: the stage is clear of the grip band ${JSON.stringify(facts.stage)}`);
      assert.ok(facts.stage.top >= facts.header - 1, `${label}: the stage is under the header`);
      assert.ok(facts.stage.height >= 150 && facts.stage.width >= 180, `${label}: the stage is big enough ${JSON.stringify(facts.stage)}`);
      if (facts.button) {
        const b = facts.button;
        assert.ok(b.left >= BAND - 1 && b.right <= W - BAND + 1 && b.bottom <= H - BAND + 1 && b.top >= facts.header, `${label}: Feed is clear of the band ${JSON.stringify(b)}`);
        assert.ok(b.height >= 48 && b.width >= 64, `${label}: Feed is big enough to touch ${JSON.stringify(b)}`);
      }
      const state = await t.debug();
      const inside = (point, what) => assert.ok(point.x >= 0 && point.x <= state.width && point.y >= 0 && point.y <= state.height, `${label}: the ${what} is on the stage ${JSON.stringify(point)}`);
      if (pet === "puppy") {
        inside(state.rects.puppy, "puppy");
        inside(state.rects.ball, "ball");
        inside(state.rects.bowl, "bowl");
        assert.ok(state.geo.left <= state.geo.right && state.geo.top < state.geo.bottom, `${label}: the puppy has room to run`);
        // Every pose, not only the ones a look happens to catch: sitting
        // down and getting up, running, wagging, eating, on its back.
        const sweep = await t.page.evaluate(() => petBoards.puppy.check("poses"));
        assert.ok(sweep.poses > 2000, `${label}: the sweep drew its poses`);
        assert.deepEqual(sweep.cut.slice(0, 5), [], `${label}: no pose of the puppy is cut off (${sweep.cut.length} of ${sweep.poses})`);
        assert.deepEqual(sweep.sunk.slice(0, 5), [], `${label}: no pose of the puppy goes into the ground, as a leg's end under its paw did (${sweep.sunk.length} of ${sweep.poses})`);
      } else if (pet === "turtle") {
        inside(state.rects.turtle, "turtle");
        assert.ok(state.geo.top <= state.geo.bottom, `${label}: the turtle has room to walk`);
        inside(state.rects.frog, "frog");
        state.seats.forEach((seat, index) => assert.ok(
          seat.x > state.geo.pond.x - state.geo.pond.rx && seat.x < state.geo.pond.x + state.geo.pond.rx,
          `${label}: lily pad ${index} is in the pond`,
        ));
        const frogSweep = await t.page.evaluate(() => petBoards.turtle.check("frog poses"));
        assert.ok(frogSweep.poses > 60, `${label}: the sweep drew the frog's looks`);
        assert.deepEqual(frogSweep.cut.slice(0, 5), [], `${label}: no look of the frog is cut off (${frogSweep.cut.length} of ${frogSweep.poses})`);
      } else if (pet === "barn") {
        state.animals.forEach((a) => inside(a, a.kind));
      } else if (pet === "horse") {
        inside(state.pony, "horse");
        inside(state.tub, "tub");
        inside(state.trough, "trough");
        state.piles.forEach((pile) => inside(pile, "pile"));
        assert.ok(state.ground.left < state.ground.right && state.ground.top < state.ground.bottom, `${label}: room to walk`);
      } else {
        state.kittens.forEach((kitten, index) => inside(kitten.hit, `kitten ${index}`));
        inside(state.rects.head, "mother's head");
        // Each kitten can be touched on its own.
        state.kittens.forEach((kitten, index) => {
          const hit = { x: kitten.hit.x, y: kitten.hit.y };
          const nearest = state.kittens.reduce((best, other, otherIndex) => (Math.hypot(other.hit.x - hit.x, other.hit.y - hit.y) < Math.hypot(state.kittens[best].hit.x - hit.x, state.kittens[best].hit.y - hit.y) ? otherIndex : best), 0);
          assert.equal(nearest, index, `${label}: kitten ${index} is nearest its own middle`);
        });
      }
      await t.assertArt(label);
    }
    assert.deepEqual(t.errors, []);
    await t.context.close();
  }
  console.log("layout: every pet fits every screen, clear of the grip band");
}

async function checkHorse(browser) {
  const t = await openPets(browser, KIOSK, "horse");
  const button = (name) => t.tapButton(`#horse-screen [data-pet-action="${name}"]`);
  const savedHorse = () => t.page.evaluate(() => JSON.parse(localStorage.getItem("animal-sounds-horse-v1")));
  const reload = async () => {
    await t.page.reload();
    await t.page.locator(".tile").first().waitFor();
    await t.spySpeech();
    await t.wake();
    await t.open("horse");
    return t.debug();
  };
  let s = await t.debug();
  const point = (p) => t.at(s, p.x, p.y);
  assert.equal(s.thought, "carrot");
  assert.deepEqual(s.wanted, ["feed"]);
  assert.equal(s.piles.length, 1);
  assert.ok(s.shownButtons.includes("cover") && !s.shownButtons.includes("scoop"));
  const neck = t.at(s, s.pony.x + 37 * s.pony.size, s.pony.y - 97 * s.pony.size);
  await t.tap(neck);
  assert.ok((await t.sounds()).includes("horse.neigh"));
  assert.match((await t.spoken())[0], /^audio\/horse\/hungry-/);
  await t.press(1, neck);
  await t.glide(1, t.line(neck, { x: neck.x - 60, y: neck.y + 10 }, 8));
  await t.lift(1);
  assert.equal((await t.debug()).pose.ears, "rest", "ears relax during a stroke");
  await button("brush");
  await t.until("brush moves over the coat", (v) => v.job === "brush");
  await t.assertArt("brushing the horse");
  await t.until("coat brushed", (v) => !v.job && v.look.just.coat);
  await button("feed");
  await t.until("eating a carrot", (v) => v.pose.carrot > 0);
  await t.assertArt("eating a carrot");
  s = await t.until("four bites", (v) => !v.job && v.care.mealPoopAt);
  assert.ok(s.care.needs.hunger < 0.01);
  assert.equal((await t.sounds()).filter((name) => name === "horse.crunch").length, 4);

  // Palm, cover, reload, scoop. Check the visible bedding as well as the save.
  const pilePixels = () => t.page.locator("#horse-screen .stall-pile").first().evaluate((canvas) => canvas.toDataURL());
  const bare = await pilePixels();
  await t.tap(point(s.piles[0]), 3, { radiusX: 65, radiusY: 65 });
  assert.equal((await t.debug()).tool, null);
  await button("cover");
  s = await t.until("covered", (v) => v.piles[0]?.covered && v.shownButtons.includes("scoop"));
  assert.notEqual(await pilePixels(), bare, "shavings drawn over the pile");
  assert.equal((await savedHorse()).poops[0].covered, true);
  s = await reload();
  assert.equal(s.piles[0].covered, true, "still covered after a restart");
  await button("scoop");
  await t.until("on the fork", (v) => v.care.scooped === 1 && !v.piles.length);
  await t.assertArt("loaded fork");
  s = await t.until("tipped into the tub", (v) => !v.tool && v.look.cleaned);
  assert.equal((await savedHorse()).scooped, 0);
  assert.ok((await t.spoken()).includes("audio/horse/tidy-1.mp3"));

  // Advance the clock past the carrot. The next pile lands in the stall.
  await t.page.evaluate(() => {
    const now = Date.now;
    Date.now = () => now() + 26000;
  });
  s = await t.until("poop after the carrot", (v) => !v.job && v.piles.length && v.log.includes("poop"), 6000);
  assert.equal(s.piles[0].covered, false);
  const from = point(s.tub);
  const to = point(s.piles[0]);
  await t.press(4, from);
  await t.glide(4, t.line(from, to, 6));
  await t.page.evaluate(() => showIdleDim());
  await t.lift(4);
  await t.wake();
  s = await t.debug();
  assert.ok(!s.tool && !s.piles[0].covered, "interrupted drag puts the fork away without covering");
  await t.press(4, from);
  await t.glide(4, t.line(from, to, 12));
  assert.equal((await t.debug()).tool, "drag");
  await t.lift(4);
  s = await t.until("dragging the fork covered it", (v) => !v.tool && v.piles[0].covered);
  await t.tap(to);
  await t.until("tapping scooped it", (v) => v.care.scooped === 1);
  await t.open("puppy");
  assert.equal((await savedHorse()).scooped, 0, "leaving finishes the tip");
  await t.open("horse");
  assert.equal((await t.debug()).piles.length, 0);
  await button("game");
  s = await t.until("saddle up", (v) => v.game?.target && v.pose.rider);
  assert.equal(s.pose.ears, "listen");
  assert.equal(await t.page.locator("#horse-screen .stall-fork").isVisible(), false);
  const first = point(s.game.target);
  const start = { x: s.pony.x, y: s.pony.y };
  await t.tap(first);
  await t.until("the horse moves before it scores", (v) => v.pony.moving && !v.game.score);
  s = await t.until("first star", (v) => v.game.score === 1 && v.game.target);
  assert.ok(Math.hypot(s.pony.x - start.x, s.pony.y - start.y) > 30);
  const second = point(s.game.target);
  await t.press(2, first);
  await t.glide(2, t.line(first, second, 10));
  s = await t.until("dragging steers to the second star", (v) => v.game.score === 2);
  await t.lift(2);
  assert.equal(s.look.shows.play, false);
  assert.ok((await t.spoken()).includes("audio/fish/count-2.mp3"));
  await button("done");
  await t.until("finish flag", (v) => !v.game && v.resultsUntil && !v.pose.rider);
  assert.equal((await savedHorse()).best, 2);
  s = await reload();
  assert.equal(s.care.best, 2);
  assert.equal(await t.page.locator("#horse-screen .pet-game-best").innerText(), "2");
  await button("game");
  await t.until("riding again", (v) => v.pose.rider);
  await t.page.evaluate(() => showIdleDim());
  s = await t.debug("horse");
  assert.ok(!s.running && !s.game && !s.resultsUntil && !s.fingers.length);
  await t.wake();
  await button("feed");
  await t.until("Feed still works after waking", (v) => v.job === "feed");
  assert.deepEqual(t.errors, []);
  await t.context.close();
  console.log("horse: brush, feed, cover, reload, scoop, drag the fork, ride by tap and drag, finish, save and wake");
}

async function checkHorseSleep(browser) {
  const action = (t, name) => t.tapButton(`#horse-screen [data-pet-action="${name}"]`);
  // A clean stall, as if it had just been scooped.
  const clean = async (t) => {
    await t.page.evaluate(() => { petBoards.horse.debug().care.poops.length = 0; });
    return t.until("Sleep shows in a clean stall", (v) => v.shownButtons.includes("sleep"), 2500);
  };
  const back = (t, s) => t.at(s, s.pony.x - s.pony.face * 30 * s.pony.size, s.pony.y - 30 * s.pony.size);

  await Promise.all(VIEWPORTS.map(async (viewport) => {
    const t = await openPets(browser, viewport, "horse");
    const { label } = viewport;
    assert.ok(!(await t.debug()).shownButtons.includes("sleep"), `${label}: a pile to cover comes first`);
    await clean(t);
    await t.assertArt(`${label}: standing`);
    await action(t, "sleep");
    const s = await t.until(`${label}: asleep`, (v) => v.asleep && v.lie === 1, 4000);
    assert.ok(s.pose.blink && s.pose.ears === "rest" && !s.thought && !s.wanted.length, `${label}: eyes shut, nothing asked for`);
    assert.ok(s.shownButtons.includes("wake") && !s.shownButtons.includes("sleep"));
    // Its nose is on the stage and clear of the trough.
    const nose = s.pony.x + s.pony.face * 153 * s.pony.size;
    assert.ok(nose > 0 && nose < s.trough.x - 60 * s.prop, `${label}: its nose has room ${JSON.stringify({ nose, trough: s.trough })}`);
    await t.assertArt(`${label}: asleep`);
    await t.page.locator("#horse-screen .pet-z").first().waitFor({ timeout: 3000 });
    assert.deepEqual(t.errors, []);
    await t.context.close();
  }));

  // Turned upright while it sleeps, its nose is still clear of the trough.
  {
    const v = await openPets(browser, { width: 1340, height: 800, label: "sideways" }, "horse");
    await clean(v);
    await action(v, "sleep");
    const wide = await v.until("asleep sideways", (one) => one.asleep && one.lie === 1, 4000);
    assert.equal(wide.pony.face, 1);
    await v.page.setViewportSize({ width: 800, height: 1340 });
    const tall = await v.until("turned upright", (one) => one.width < one.height, 3000);
    assert.ok(tall.asleep && tall.pony.x + tall.pony.face * 153 * tall.pony.size < tall.trough.x - 60 * tall.prop, "its nose is clear after a turn");
    await v.assertArt("asleep after a turn");
    await v.context.close();
  }

  const t = await openPets(browser, KIOSK, "horse");
  await clean(t);
  const toBed = async () => {
    await action(t, "sleep");
    return t.until("asleep", (v) => v.asleep && v.lie === 1, 5000);
  };
  // Stroked, it sleeps on. A tap wakes it with a whinny.
  let s = await toBed();
  const a = back(t, s);
  await t.press(1, a);
  await t.glide(1, t.line(a, { x: a.x + 60, y: a.y }, 8));
  await t.lift(1);
  assert.ok((await t.debug()).asleep, "a stroke doesn't wake it");
  await t.clearSounds();
  await t.tap(a);
  s = await t.until("up by a tap", (v) => !v.asleep && v.lie === 0, 2000);
  assert.ok((await t.sounds()).includes("horse.neigh"));
  assert.ok(s.shownButtons.includes("sleep"));

  // The button, and dinner: it stands up before it eats.
  await toBed();
  await action(t, "wake");
  await t.until("up by the button", (v) => !v.asleep && v.lie === 0, 2000);
  await toBed();
  await action(t, "feed");
  s = await t.until("up for a carrot", (v) => v.job === "feed" && v.pose.carrot > 0 && v.lie === 0, 2000);
  // Asked while it is busy, it goes to bed afterwards.
  await action(t, "sleep");
  assert.equal((await t.debug()).asleep, false, "it finishes its carrot");
  s = await t.until("then to bed", (v) => v.asleep && v.lie === 1, 6000);
  assert.ok(s.care.needs.hunger < 0.01);

  // Another tab and the dim leave it asleep, and the stall is cleaned round it.
  await t.open("puppy");
  await t.open("horse");
  assert.ok((await t.debug()).asleep, "asleep after another tab");
  await t.page.evaluate(() => showIdleDim());
  await t.wake();
  await t.page.waitForFunction(() => petBoards.horse.debug().running);
  assert.ok((await t.debug()).asleep, "asleep after the dim");
  await t.page.evaluate(() => petBoards.horse.debug().care.poops.push({ x: 0.72, y: 0.825, covered: false }));
  await t.until("Cover shows", (v) => v.shownButtons.includes("cover") && !v.shownButtons.includes("wake"), 2500);
  await action(t, "cover");
  await t.until("covered", (v) => v.piles[0]?.covered && !v.tool, 3000);
  await action(t, "scoop");
  s = await t.until("tidied", (v) => !v.tool && !v.piles.length, 3000);
  assert.ok(s.asleep && s.lie === 1, "cleaning doesn't wake it");

  // The floor calls it over, and Ride saddles it standing up.
  await t.tap(t.at(s, s.ground.right, s.ground.bottom));
  await t.until("up and over", (v) => !v.asleep && v.pony.moving, 2000);
  await toBed();
  await action(t, "game");
  s = await t.until("riding", (v) => v.game && v.pose.rider, 2000);
  assert.ok(!s.asleep && s.pose.lie === 0);
  await action(t, "done");
  await t.until("home again", (v) => !v.game && !v.resultsUntil, 5000);

  // Left alone, it goes to sleep by itself.
  await t.page.evaluate(() => { Object.assign(petBoards.horse.debug().care.needs, { thirst: 0 }); });
  await t.until("asleep by itself", (v) => v.asleep && v.lie === 1, 24000);
  assert.deepEqual(t.errors, []);
  await t.context.close();
  console.log("horse-sleep: to bed by the button and by itself, woken every way, asleep on every screen");
}

async function checkTrail(browser) {
  const t = await openPets(browser, KIOSK, "horse");
  const action = (name) => t.tapButton('#horse-screen [data-pet-action="' + name + '"]');
  let s = await t.debug();
  await t.tap(t.at(s, s.trough.x, s.trough.y));
  s = await t.until("muzzle down at the trough", (v) => v.pose.drink > 0.94);
  assert.ok(Math.abs(s.pony.x + s.pony.size * 112 - s.trough.x) < 2);
  await t.assertArt("drinking");
  s = await t.until("refreshed", (v) => !v.job && v.care.needs.thirst < 0.001);
  assert.equal((await t.sounds()).filter((event) => event === "horse.sip").length, 3);
  await action("game");
  await t.until("saddled", (v) => v.game?.target);
  await action("jump");
  await t.until("jump on the spot", (v) => v.pose.jump > 0.75);
  await t.assertArt("jump");
  s = await t.until("landed", (v) => v.log.includes("land"));
  for (const [i, kind] of ["rail", "puddle", "rail", "puddle", "rainbow"].entries()) {
    assert.equal(s.game.feature.kind, kind);
    await t.assertArt(kind);
    await t.tap(t.at(s, s.game.target.x, s.game.target.y));
    s = await t.until("ride to " + kind, (v) => v.game?.score === i + 1 && v.game.target);
  }
  assert.equal(s.log.filter((event) => event === "rail").length, 2);
  assert.equal(s.log.filter((event) => event === "splash").length, 2);
  assert.ok(s.pose.rainbow && s.look.shows.thirst);
  assert.equal(await t.page.locator(".horse-stars .lit").count(), 5);
  await action("done");
  await t.until("return to the stable", (v) => !v.game && !v.resultsUntil);
  await action("drink");
  await t.until("drinking again", (v) => v.job === "drink");
  await t.open("barn");
  await t.open("horse");
  s = await t.debug();
  assert.equal(s.job, null);
  assert.ok(s.look.shows.thirst && s.care.best === 5);
  await t.until("thirsty horse finds the trough", (v) => v.job === "drink", 13500);
  await t.until("thirst quenched", (v) => !v.look.shows.thirst);
  assert.deepEqual(t.errors, []);
  await t.context.close();
  console.log("trail: manual and automatic drinks, interrupted walk, jumps, puddles and rainbow");
}

async function checkLayers(browser) {
  for (const viewport of [KIOSK, { width: KIOSK.height, height: KIOSK.width }]) {
    const t = await openPets(browser, viewport, "horse");
    const s = await t.debug();
    await t.tap(t.at(s, s.trough.x, s.trough.y));
    await t.until("lowered head", (v) => v.pose.drink > 0.94);
    const layers = () => t.page.evaluate(() => {
      const sprites = document.querySelectorAll("#horse-screen .palomino, #horse-screen .water-trough, " +
        "#horse-screen .drinking-head, #horse-screen .trough-rim");
      return [...sprites].filter((c) => !c.hidden)
        .sort((a, b) => a.style.zIndex - b.style.zIndex).map((c) => c.classList[1]);
    });
    assert.deepEqual(await layers(), ["palomino", "water-trough", "drinking-head", "trough-rim"]);
    await t.assertArt("horse drinking");
    await t.until("head raised", (v) => !v.job);
    assert.deepEqual(await layers(), ["palomino", "water-trough", "trough-rim"]);
    await t.assertArt("horse standing at the trough");

    await t.open("kittens");
    await t.tapButton('#kittens-screen [data-pet-action="feed"]');
    let previous = Infinity;
    for (let bites = 5; bites > 0; bites--) {
      await t.until("cat food " + bites, (v) => v.bowl.shown && Math.ceil(v.bowl.food * 5) === bites);
      const { food, outside } = await t.page.locator(".cat-bowl").evaluate((canvas) => {
        const { width, height } = canvas;
        const ctx = canvas.getContext("2d");
        const pixels = ctx.getImageData(0, 0, width, height).data;
        const w = petBoards.kittens.debug().bowl.w * ctx.getTransform().a;
        let food = 0, outside = 0;
        for (let i = 0; i < width * height; i++) {
          // Orange kibble, including its antialiased edges against the pink bowl.
          if (pixels[i*4+1] - pixels[i*4+2] < 30) continue;
          food++;
          const x = i % width + 0.5 - w * 0.6;
          const y = Math.floor(i / width) + 0.5 - w * 0.26;
          if (Math.hypot(x / (w * 0.425), y / (w * 0.09)) > 1) outside++;
        }
        return { food, outside };
      });
      assert.equal(outside, 0, "all kibble inside the opening");
      assert.ok(food > 0 && food < previous, "a little less visible food with each bite");
      previous = food;
    }
    await t.until("dinner finished", (v) => !v.bowl.shown);
    assert.deepEqual(t.errors, []);
    await t.context.close();
  }
  console.log("layers: trough, muzzle and all five bites inside the cat bowl in both tablet orientations");
}

async function checkBarn(browser) {
  const t = await openPets(browser, KIOSK, "barn");
  const s = await t.debug();
  const animal = (kind, state = s) => state.animals.find((a) => a.kind === kind);
  const tap = (kind) => t.tap(t.at(s, animal(kind).x, animal(kind).y));
  await tap("pig");
  await tap("piglet");
  await t.until("both pigs splash", (v) => animal("pig", v).dirty && animal("piglet", v).dirty);
  await tap("cow");
  await tap("cow");
  await tap("cow");
  assert.equal(animal("cow", await t.debug()).milk, 3);
  await tap("hen");
  assert.ok(animal("hen", await t.debug()).egg);
  await tap("hen");
  assert.ok(animal("hen", await t.debug()).chick);
  await tap("duck");
  await t.until("dive", (v) => v.log.includes("dive"));
  const sheep = animal("sheep");
  const point = (x, y) => t.at(s, sheep.x + x * sheep.s, sheep.y + y * sheep.s);
  await t.press(1, point(-57, -25));
  await t.glide(1, t.line(point(-57, -25), point(68, -25), 9));
  const partial = await t.debug();
  assert.ok(partial.shorn > 0 && partial.shorn < 15, "shear just the top row");
  await t.glide(1, t.line(point(68, 19), point(-57, 19), 10));
  await t.lift(1);
  await t.until("a bare sheep", (v) => v.shorn === 15);
  await t.assertArt("the whole barnyard");
  const sounds = await t.sounds();
  for (const { kind } of s.animals) assert.ok(sounds.includes("barn.call " + kind + " false"), "hear the " + kind);
  await t.tapButton('#barn-screen [data-pet-action="rain"]');
  await t.until("rain washes both pigs and brings the wool back", (v) => v.raining && !v.animals.some((a) => a.dirty) && v.shorn === 0);
  for (let i = 0; i < 3; i++) await tap("sheep");
  assert.equal((await t.debug()).shorn, 15, "taps can shear the whole sheep too");
  assert.deepEqual(t.errors, []);
  await t.context.close();
  console.log("barn: both oinks, mud, milk, egg, chick, duck dive, shear by touch and rain");
}

async function checkStalls(browser) {
  for (const viewport of [KIOSK, { width: 568, height: 320 }]) {
    const t = await openPets(browser, viewport, "barn");
    let s = await t.debug();
    const at = (p) => t.at(s, p.x, p.y);
    const animal = (kind, v = s) => v.animals.find((a) => a.kind === kind);
    const house = () => at(s.barn);
    const carry = async (kind, to, id = 1) => {
      const from = at(animal(kind));
      await t.press(id, from);
      await t.glide(id, t.line(from, to, 7), 10);
      await t.until("carry " + kind, (v) => animal(kind, v).held);
    };
    const settled = async (count) => {
      s = await t.until(count + " in the barn", (v) => {
        const inside = v.animals.filter((a) => a.stall !== null);
        return inside.length === count && !v.animals.some((a) => a.held || a.traveling);
      });
      assert.equal(new Set(s.animals.map((a) => a.stall).filter((i) => i !== null)).size, count);
    };

    // A miss comes home. Losing a touch over the barn never commits it.
    await carry("pig", t.at(s, s.width / 2, s.height * 0.6));
    await t.lift(1);
    await settled(0);
    await carry("pig", house());
    await t.page.evaluate(() => showIdleDim());
    await t.lift(1);
    await t.wake();
    await settled(0);
    await carry("pig", t.at(s, s.barn.x, s.barn.y - 110 * s.barn.sy));
    await t.until("barn doors slide apart", (v) => v.barn.open > 0.9);
    await t.assertArt("pig at the loft");
    await t.lift(1);
    await settled(1);
    assert.equal(animal("pig").y, s.barn.y);
    assert.equal(animal("pig").dirty, false);
    await t.assertArt("pig in the window");
    await t.tap(at(animal("pig")));
    await settled(0);

    // Tapping the hen, then the barn, brings in that hen with her chick.
    await t.tap(at(animal("hen")));
    await t.tap(at(animal("hen")));
    await t.tap(house());
    await settled(1);
    assert.ok(animal("hen").chick && animal("hen").stall !== null);
    await carry("hen", t.at(s, s.width * 0.7, s.height * 0.62));
    await t.lift(1);
    await settled(0);
    assert.ok(animal("hen").chick);

    // Two simultaneous drops at the same doors take separate windows.
    await carry("pig", house(), 1);
    await carry("piglet", house(), 2);
    await t.lift(2);
    await t.lift(1);
    await settled(2);
    const saved = s.animals.map((a) => a.stall);
    await t.tapButton('#barn-screen [data-pet-action="song"]');
    await t.until("sing", (v) => v.song?.playing, 8000);
    assert.ok(await t.page.locator(".barn-house").isHidden());
    await t.tapButton('#barn-screen [data-pet-action="done"]');
    await t.until("back in the yard", (v) => !v.song);
    await t.page.setViewportSize({ width: viewport.height, height: viewport.width });
    s = await t.until("turn the tablet", (v) => v.width !== s.width);
    assert.deepEqual(s.animals.map((a) => a.stall), saved);
    for (const kind of ["sheep", "duck", "cow", "hen"]) {
      const farWindow = t.at(s, s.barn.x + 350 * s.barn.sx, s.barn.y);
      await carry(kind, kind === "sheep" ? farWindow : house());
      await t.lift(1);
    }
    await settled(6);
    assert.equal(animal("sheep").stall, 5, "place the sheep in the window we aimed for");
    s = await t.until("all together on the straw", (v) => v.barn.indoors);
    assert.equal(s.shorn, 0, "carrying the sheep doesn't shear it");
    assert.ok(s.animals.every((a) => a.y > s.barn.y));
    await t.assertArt("all six inside");
    await t.open("horse");
    await t.open("barn");
    assert.ok((await t.debug()).barn.indoors);
    await t.tap(at(animal("duck")));
    await settled(5);
    assert.equal(animal("duck").stall, null);
    assert.equal(s.barn.indoors, false);
    await t.page.emulateMedia({ reducedMotion: "reduce" });
    const door = t.page.locator(".barn-door");
    await door.press("Enter");
    await t.until("back inside", (v) => v.barn.indoors);
    await t.tap(house());
    await settled(0);
    assert.ok(s.log.includes("barn full") && !s.barn.indoors);
    await t.tap(at(animal("duck")));
    await t.until("the duck can dive again", (v) => v.log.includes("dive"));
    assert.deepEqual(t.errors, []);
    await t.context.close();
  }
  console.log("stalls: drag, tap, two hands, interrupted touch, song, rotation, indoor view, keyboard and return");
}

async function checkHay(browser) {
  const HAY = '#barn-screen [data-pet-action="hay"]';
  const cowOf = (v) => v.animals.find((a) => a.kind === "cow");
  const openBarn = async (viewport) => {
    const t = await openPets(browser, viewport, "barn");
    const at = async (kind) => {
      const v = await t.debug();
      const { x, y } = kind === "door" ? v.barn : v.animals.find((a) => a.kind === kind);
      return t.at(v, x, y);
    };
    const cowIn = async () => {
      await t.tap(await at("cow"));
      await t.tap(await at("door"));
      return t.until("the cow is in the barn", (v) => cowOf(v).stall !== null && !cowOf(v).traveling);
    };
    const everyoneIn = async () => {
      for (let i = 0; i < 6; i += 1) {
        if ((await t.debug()).animals.every((a) => a.stall !== null)) break;
        await t.page.evaluate(() => document.querySelector("#barn-screen .barn-door").click());
        await wait(60);
      }
      return t.until("everyone is inside", (v) => v.barn.indoors);
    };
    const munches = async () => (await t.sounds()).filter((sound) => sound === "barn.munch").length;
    const wanted = async () => (await t.debug()).wanted.includes("hay");
    // The whole meal, from the hay reaching the cow.
    const meal = async (label) => {
      await t.until(`${label}: the cow takes the hay`, (v) => v.hay.left === 5);
      await t.assertArt(`${label}: hay in its mouth`);
      await t.until(`${label}: a few bites on`, (v) => v.hay.left === 2);
      await t.assertArt(`${label}: a little hay left`);
      const v = await t.until(`${label}: all eaten`, (v) => v.hay.left === 0);
      assert.equal(v.log.at(-1), "hay eaten");
      assert.equal(await munches(), 5, `${label}: a munch for each bite`);
      assert.equal((await t.sounds()).filter((sound) => sound === "barn.call cow false").length, 1, `${label}: and a moo`);
      assert.equal(await wanted(), false, `${label}: the button is still once it is fed`);
      await t.clearSounds();
    };
    return { t, at, cowIn, everyoneIn, munches, wanted, meal };
  };

  const windows = async () => {
    const { t, at, cowIn, munches, wanted, meal } = await openBarn(KIOSK);
    assert.ok(await t.page.locator(HAY).isHidden(), "no hay for a cow in the yard");
    await cowIn();
    assert.ok(await t.page.locator(HAY).isVisible() && await wanted(), "the button comes, and breathes");
    await t.clearSounds();
    await t.tapButton(HAY);
    await t.until("hay in the air", (v) => v.hay.mode === "tossed");
    await t.assertArt("hay tossed from the loft");
    // Pressed again on its way: still one armful.
    await t.tapButton(HAY);
    await meal("at the window");
    // Let out in the middle of a meal, it stops eating.
    await t.tapButton(HAY);
    await t.until("eating again", (v) => v.hay.left === 4);
    await t.tap(await at("cow"));
    let v = await t.until("out it comes", (v) => cowOf(v).stall === null);
    assert.equal(v.hay.left, 0);
    assert.ok(await t.page.locator(HAY).isHidden(), "and the button goes");
    const heard = await munches();
    await wait(800);
    assert.equal(await munches(), heard, "with no more munching");
    // Let out with hay on its way.
    await cowIn();
    await t.tapButton(HAY);
    await t.tap(await at("cow"));
    await wait(900);
    v = await t.debug();
    assert.deepEqual([v.hay.mode, v.hay.left], ["ready", 0]);
    // Another meal, by keyboard, and a song in the middle of it.
    await cowIn();
    await t.page.locator(HAY).press("Enter");
    await t.until("fed by keyboard", (v) => v.hay.left > 0);
    await t.tapButton('#barn-screen [data-pet-action="song"]');
    await t.until("singing", (v) => v.song);
    assert.ok(await t.page.locator(HAY).isHidden(), "no hay in the band");
    await t.tapButton('#barn-screen [data-pet-action="done"]');
    v = await t.until("back in the yard", (v) => !v.song);
    assert.equal(v.hay.left, 0);
    assert.ok(await t.page.locator(HAY).isVisible(), "and hay again after it");
    // Left hungry for another tab, it is hungry on return.
    await t.tap(await at("cow"));
    await cowIn();
    await t.open("horse");
    await t.open("barn");
    assert.ok(await wanted());
    // With reduced motion it is fed at once.
    await t.page.emulateMedia({ reducedMotion: "reduce" });
    await t.tapButton(HAY);
    const { mode } = (await t.until("fed", (v) => v.hay.left > 0 || v.hay.mode === "tossed")).hay;
    assert.equal(mode, "ready", "with nothing flying");
    assert.deepEqual(t.errors, []);
    await t.context.close();
  };

  const inside = async (viewport) => {
    const { t, everyoneIn, meal } = await openBarn(viewport);
    let v = await everyoneIn();
    const label = viewport.label;
    const heap = () => t.at(v, v.hay.x, v.hay.y - 14 * cowOf(v).s);
    const bales = () => t.at(v, v.barn.x + 178 * v.barn.insideScale, v.barn.y + 70 * v.barn.sy - 14 * v.barn.insideScale);
    const cow = () => t.at(v, cowOf(v).x, cowOf(v).y);
    const drag = async (id, from, to) => {
      await t.press(id, from);
      await t.glide(id, t.line(from, to, 8));
    };
    await t.assertArt(`${label}: hay by the bales`);
    await t.clearSounds();
    // The loose hay, and then some off the bales across the barn.
    for (const [name, from] of [["the heap", heap()], ["a bale", bales()]]) {
      await drag(1, from, cow());
      const held = await t.debug();
      assert.deepEqual([held.hay.mode, held.hay.left], ["held", 0], `${label}: ${name} is held`);
      await t.assertArt(`${label}: hay held out to the cow`);
      // A second finger finds no more to take.
      await t.press(2, heap());
      await t.glide(2, t.line(heap(), t.at(v, v.width / 2, v.height * 0.9), 5));
      await t.lift(2);
      assert.equal((await t.debug()).hay.mode, "held");
      await t.lift(1);
      await meal(`${label}, ${name}`);
      v = await t.debug();
      assert.ok(v.barn.indoors && v.hay.mode === "ready", `${label}: more hay is ready`);
    }
    // A tap on the hay sends it over.
    await t.tap(heap());
    await meal(`${label}, tapped`);
    // Let go of somewhere else, or lost over the cow: back to the bales.
    await drag(1, heap(), t.at(v, v.width / 2, v.height * 0.94));
    await t.lift(1);
    await wait(500);
    v = await t.debug();
    assert.deepEqual([v.hay.mode, v.hay.left], ["ready", 0], `${label}: a miss goes back`);
    await drag(1, heap(), cow());
    await t.page.evaluate(() => showIdleDim());
    await t.lift(1);
    await t.wake();
    await wait(300);
    v = await t.debug();
    assert.deepEqual([v.hay.mode, v.hay.left, v.barn.indoors], ["ready", 0, true], `${label}: a lost touch feeds no one`);
    // The animals and the way out keep their own touches.
    await t.tap(cow());
    await t.until("the cow goes out", (v) => cowOf(v).stall === null && !v.barn.indoors);
    assert.deepEqual(t.errors, []);
    await t.context.close();
  };

  // The button comes without moving the stage, and fits.
  const fits = async (viewport) => {
    const { t, cowIn } = await openBarn(viewport);
    const stage = () => t.page.locator("#barn-screen .pet-stage").boundingBox();
    const before = await stage();
    await cowIn();
    // (Settled: it rises into place.)
    await wait(500);
    assert.deepEqual(await stage(), before, `${viewport.label}: the stage stays as it was`);
    const boxes = await t.page.locator("#barn-screen .pet-button:not([hidden])").evaluateAll((all) => all.map((one) => {
      const { left, top, right, bottom } = one.getBoundingClientRect();
      return { left, top, right, bottom, over: one.scrollWidth > one.clientWidth + 1 || one.scrollHeight > one.clientHeight + 1 };
    }));
    assert.equal(boxes.length, 3);
    for (const box of boxes) {
      assert.ok(!box.over && box.left >= BAND - 1 && box.right <= viewport.width - BAND + 1 && box.top >= 0 && box.bottom <= viewport.height - BAND + 1, `${viewport.label}: a button fits ${JSON.stringify(box)}`);
    }
    assert.deepEqual(t.errors, []);
    await t.context.close();
  };
  await Promise.all([windows(), ...[KIOSK, VIEWPORTS[1], VIEWPORTS[4], VIEWPORTS[6]].map(inside)]);
  await Promise.all([KIOSK, ...VIEWPORTS].map(fits));
  console.log("hay: tossed to the window, dragged and tapped inside, missed, lost, two hands, let out, song, keyboard, reduced motion and every screen");
}

async function checkSong(browser) {
  const t = await openPets(browser, KIOSK, "barn", (context) => context.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    window.verses = new Set();
    HTMLMediaElement.prototype.play = function (...args) {
      if (this.src.includes("/audio/barn/")) {
        window.verseAudio = this;
        window.verses.add(this.src);
      }
      return play.apply(this, args);
    };
  }));
  const action = (name) => t.tapButton('#barn-screen [data-pet-action="' + name + '"]');
  const start = async () => {
    await action("song");
    return t.until("play the first verse", (v) => v.song?.time > 0.2 && v.song.playing, 8000);
  };
  const silent = async () => {
    await t.page.waitForFunction(() => !petBoards.barn.debug().song, null, { timeout: 1200 });
    assert.ok(await t.page.evaluate(() => window.verseAudio.paused && !window.verseAudio.hasAttribute("src")));
  };
  // The simple local server has no byte ranges, so seeks reset to 0.
  // Exercise the real media clock and ended event at a faster tempo.
  const tempo = (rate) => t.page.evaluate((value) => { window.verseAudio.playbackRate = value; }, rate);
  const s = await start();
  assert.equal(s.song.kind, "pig");
  await tempo(3);
  await t.until("the refrain", (v) => v.song?.line === 1);
  assert.match(await t.page.locator(".barn-lyrics .sung").innerText(), /^[EIO]/);
  const cow = s.song.icons.find((icon) => icon.kind === "cow");
  await t.tap(t.at(s, cow.x, cow.y));
  await t.until("queue a cow", (v) => v.song?.kind === "pig" && v.song.queued === "cow");
  await t.assertArt("singing");
  await tempo(1);
  for (const [word, beat] of [["his", 17], ["farm", 18], ["he", 19], ["had", 20], ["a", 21], ["pig", 22]]) {
    await t.until(word, (v) => v.song?.time >= (beat + 1.3) * 0.35);
    assert.equal(await t.page.locator(".barn-lyrics .sung").textContent(), word);
  }
  await tempo(10);
  await t.until("automatically sing the chosen verse", (v) => v.song?.kind === "cow" && v.song.time > 0.2, 8000);
  await tempo(3);
  await t.page.waitForFunction(() => document.querySelector(".barn-lyrics .sung")?.textContent === "moo", null, { timeout: 6000 });
  assert.equal((await t.debug()).song.line, 5);
  await action("next");
  await t.until("skip to duck", (v) => v.song?.kind === "duck" && v.song.playing);
  await t.page.setViewportSize({ width: 800, height: 412 });
  await t.until("rotate", (v) => v.width > v.height && v.song?.time > 0.2);
  await t.assertArt("singing sideways");
  await action("done");
  await silent();
  await start();
  await t.open("horse");
  await silent();
  await t.open("barn");
  await start();
  await t.page.evaluate(() => showIdleDim());
  await silent();
  await t.wake();
  await start();
  for (let i = 1; i <= 5; i++) {
    await t.until("verse " + i, (v) => v.song?.verse === i && v.song.time > 0.1 && v.song.time < 20, 8000);
    await tempo(10);
  }
  await t.until("the show ends", (v) => !v.song);
  await silent();
  // The original "his" broke up mid-vowel and both "a"s almost vanished.
  // Compare the waveform with itself one pitch period later, 50–200 ms
  // into each note. A sustained vowel repeats, a hiss or the band alone
  // has much weaker correlation at the singer's pitch.
  const notes = await t.page.evaluate(async () => {
    const rate = 24000;
    const decoder = new OfflineAudioContext(1, 1, rate);
    const results = [];
    for (const src of window.verses) {
      const audio = await decoder.decodeAudioData(await (await fetch(src)).arrayBuffer());
      const samples = audio.getChannelData(0);
      for (const [beat, word, hz] of [[5, "a", 247], [17, "his", 294], [19, "he", 220], [21, "a", 247]]) {
        const start = Math.round((beat + 1) * 0.35 * rate);
        const lag = Math.round(rate / hz);
        let dot = 0, energy = 0;
        for (let i = start + 0.05 * rate; i < start + 0.2 * rate; i++) {
          dot += samples[i] * samples[i + lag];
          energy += samples[i] ** 2;
        }
        results.push({ src, beat, word, correlation: dot / energy });
      }
    }
    return results;
  });
  assert.equal(notes.length, 5 * 4);
  assert.deepEqual(notes.filter((note) => !(note.correlation > 0.6)), [], "sustained vowels in all five verses");
  await t.page.route("**/audio/barn/pig.mp3", (route) => route.abort(), { times: 1 });
  await action("song");
  await t.until("interrupted download offers a retry", (v) => v.log.includes("song unavailable"));
  await silent();
  await start();
  await t.page.evaluate(() => lockForBreak());
  await silent();
  assert.equal((await t.debug("barn")).running, false);
  assert.deepEqual(t.errors, []);
  await t.context.close();
  console.log("song: synchronized lyrics, animal selection, skipping, rotation, dim, replay, natural end, retry and break");
}

async function checkHorseFit(browser) {
  for (const viewport of [KIOSK, { width: 480, height: 800 }, { width: 320, height: 568 }, { width: 568, height: 320 }]) {
    const label = `${viewport.width}x${viewport.height}`;
    const grown = PetCare.create("horse", Date.now() - 8 * PetCare.HOUR);
    grown.goodMs = 240 * PetCare.DAY;
    const t = await openPets(browser, viewport, "horse", (context) => context.addInitScript((save) => {
      localStorage.setItem("animal-sounds-horse-v1", JSON.stringify(save));
    }, grown));
    const action = (name) => t.tapButton(`#horse-screen [data-pet-action="${name}"]`);
    let s = await t.debug();
    assert.equal(s.look.stage, "grown");
    assert.equal(s.piles.length, 4);
    const buttons = await t.page.locator("#horse-screen .pet-button:not([hidden])").evaluateAll((list) =>
      list.filter((el) => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1).map((el) => el.dataset.petAction));
    assert.deepEqual(buttons, [], `${label}: care pictures and labels fit`);
    for (const pile of s.piles) {
      const closest = Math.min(...s.piles.filter((other) => other !== pile).map((p) => Math.hypot(p.x - pile.x, p.y - pile.y)));
      assert.ok(closest > 83 * s.prop, `${label}: room to tap each pile`);
    }
    const last = s.piles.at(-1);
    const spot = t.at(s, last.x, last.y);
    await t.tap(spot);
    // A quick second tap can come while the fork is still on its way.
    await t.tap(spot);
    await t.until("only that pile is covered", (v) => v.piles.at(-1).covered && v.look.covered === 1);
    await t.until("tap again to scoop", (v) => !v.tool && v.piles.length === 3 && !v.look.covered);
    await action("game");
    s = await t.until("ride", (v) => v.game?.target);
    const ride = async (score) => {
      await t.assertArt(`${label} rider and star`);
      const target = s.game.target;
      assert.ok(target.y + 53 * s.prop <= s.height, `${label}: the star fits`);
      await t.tap(t.at(s, target.x, target.y));
      s = await t.until("collected the star", (v) => v.game?.score === score && v.game.target);
    };
    await ride(1);
    const oldWidth = s.width;
    await t.page.setViewportSize({ width: viewport.height, height: viewport.width });
    s = await t.until("turn the screen", (v) => v.width !== oldWidth && v.game?.target);
    assert.equal(s.game.score, 1);
    await ride(2);
    await action("done");
    s = await t.until("back to the stall", (v) => !v.game && v.resultsUntil);
    assert.equal(s.piles.length, 3, "the stall stayed as it was during the ride");
    assert.deepEqual(t.errors, []);
    await t.context.close();
  }
  console.log("horse-fit: four separate piles, tap twice, ride, turn the screen, score again and return to the stall");
}

async function checkPuppy(browser) {
  const t = await openPets(browser, TABLET, "puppy");
  let state = await t.until("the puppy settles", (value) => value.state === "idle" && value.puppy.hop === 0, 3000);

  // A tap: a hop and a yip.
  await t.clearSounds();
  await t.tap(t.at(state, state.rects.puppy.x, state.rects.puppy.y));
  await t.until("the puppy hops", (value) => value.puppy.hop > 4, 1000);
  assert.ok((await t.sounds()).includes("puppy.yip"), "it yips");
  await t.assertArt("puppy hopping");
  state = await t.until("the puppy lands", (value) => value.puppy.hop === 0, 2000);

  // Stroking: eyes shut, then a roll over for a belly rub, then up again.
  {
    const r = state.rects.puppy;
    const a = t.at(state, r.x - r.rx * 0.4, r.y);
    const b = t.at(state, r.x + r.rx * 0.4, r.y);
    await t.press(1, a);
    const started = Date.now();
    let rolled = false;
    while (Date.now() - started < 3200) {
      await t.glide(1, t.line(a, b, 8), 20);
      await t.glide(1, t.line(b, a, 8), 20);
      if ((await t.debug()).puppy.rolled) {
        rolled = true;
        break;
      }
    }
    assert.ok(rolled, "a long stroke rolls it over");
    const during = await t.debug();
    assert.equal(during.state, "rolled");
    assert.ok(during.floats > 0, "hearts float up");
    assert.ok((await t.sounds()).includes("puppy.pant"), "it pants happily");
    await t.assertArt("puppy rolled");
    // Quick taps on its tummy: hearts, but one pant at a time (it lasts
    // 1.8 s).
    await t.clearSounds();
    const now = await t.debug();
    for (let i = 0; i < 5; i += 1) await t.tap(t.at(now, r.x, r.y), 5);
    assert.equal((await t.debug()).state, "rolled", "still on its back");
    const pants = (await t.sounds()).filter((entry) => entry === "puppy.pant").length;
    assert.ok(pants <= 1, `quick tummy taps do not stack the panting (${pants})`);
    await t.lift(1);
    state = await t.until("it gets up", (value) => value.state === "idle" && !value.puppy.rolled, 3500);
  }

  // A throw: carried, flung, chased and brought back.
  {
    await t.clearSounds();
    const ball = state.rects.ball;
    const from = t.at(state, ball.x, ball.y);
    await t.press(2, from);
    await t.glide(2, t.line(from, { x: from.x - 40, y: from.y + 20 }, 6), 16);
    state = await t.until("the puppy watches the ball", (value) => value.ball.held !== null && value.state === "watch", 1500);
    await t.assertArt("puppy watching");
    const start = { x: from.x - 40, y: from.y + 20 };
    const to = { x: start.x - 260, y: start.y - 160 };
    await t.glide(2, t.line(start, to, 6), 12);
    await t.lift(2);
    state = await t.until("it chases the ball", (value) => value.state === "chase" && value.ball.held === null, 1500);
    assert.ok(state.log.some((entry) => /^drop \d+/.test(entry) && Number(entry.split(" ")[1]) > 120), "a flick throws it");
    state = await t.until("it catches the ball", (value) => value.puppy.hasBall, 6000);
    await t.assertArt("puppy with the ball");
    state = await t.until("it brings it back", (value) => value.state === "idle" && !value.puppy.hasBall, 6000);
    const near = Math.hypot(state.ball.x - state.puppy.x, state.ball.y - state.puppy.y);
    assert.ok(near < state.geo.unit * 1.2, `the ball lies at its feet (${Math.round(near)} px)`);
    const heard = await t.sounds();
    assert.ok(heard.includes("puppy.squeak") && heard.includes("puppy.bark"), `squeak and bark: ${heard}`);
  }

  // A tap on the ball kicks it, and the puppy goes after it.
  {
    state = await t.debug();
    const ball = state.rects.ball;
    const before = { ...state.ball };
    await t.tap(t.at(state, ball.x, ball.y));
    // From the log: a short chase can be over between two looks.
    state = await t.until("the kick sends the puppy after it", (value) => value.log.slice(value.log.lastIndexOf("tap ball")).includes("puppy chase"), 1500);
    await wait(300);
    const moved = await t.debug();
    assert.ok(Math.hypot(moved.ball.x - before.x, moved.ball.y - before.y) > 10 || moved.puppy.hasBall, "the ball moves");
    await t.until("it brings the kicked ball back", (value) => value.state === "idle" && !value.puppy.hasBall, 8000);
  }

  // Feed: kibble in the bowl, eaten bite by bite.
  {
    await t.clearSounds();
    await t.tapButton('#puppy-screen [data-pet-action="feed"]');
    state = await t.until("the bowl fills", (value) => value.bowl.kibble === 10, 1000);
    assert.ok((await t.sounds()).includes("puppy.pour"), "kibble pours");
    state = await t.until("it eats", (value) => value.state === "eat", 4000);
    await t.assertArt("puppy eating");
    state = await t.until("it eats it all", (value) => value.bowl.kibble === 0 && value.state === "idle", 9000);
    const crunches = (await t.sounds()).filter((entry) => entry === "puppy.crunch").length;
    assert.equal(crunches, 10, "a crunch a bite");
  }

  // An empty bowl: a sniff, a whine, and Feed glows.
  {
    await t.clearSounds();
    await wait(400);
    state = await t.debug();
    await t.tap(t.at(state, state.rects.bowl.x, state.rects.bowl.y));
    await t.until("it sniffs the empty bowl", (value) => value.state === "sniff", 4000);
    await t.until("then it's done sniffing", (value) => value.state === "idle", 4000);
    assert.ok((await t.sounds()).includes("puppy.whine"), "it whines");
    assert.ok(await t.page.locator('#puppy-screen [data-pet-action="feed"]').evaluate((button) => button.classList.contains("wanted")), "Feed glows");
  }

  // Feed pressed as soon as it glows, mid-sniff: dinner, and the next empty
  // bowl gets its whine and glow again.
  {
    await wait(400);
    state = await t.debug();
    await t.tap(t.at(state, state.rects.bowl.x, state.rects.bowl.y));
    await t.clearSounds();
    await t.until("it sniffs again", (value) => value.state === "sniff", 4000);
    const started = Date.now();
    while (!(await t.sounds()).includes("puppy.whine") && Date.now() - started < 2500) await wait(30);
    assert.equal((await t.debug()).state, "sniff", "Feed is pressed while it still sniffs");
    await t.tapButton('#puppy-screen [data-pet-action="feed"]');
    await t.until("it eats", (value) => value.state === "eat", 3000);
    state = await t.until("all of it", (value) => value.bowl.kibble === 0 && value.state === "idle", 9000);
    await wait(400);
    await t.clearSounds();
    state = await t.debug();
    await t.tap(t.at(state, state.rects.bowl.x, state.rects.bowl.y));
    await t.until("the empty bowl again", (value) => value.state === "sniff", 4000);
    await t.until("sniffed", (value) => value.state === "idle", 4000);
    assert.ok((await t.sounds()).includes("puppy.whine"), "it whines again");
    assert.ok(await t.page.locator('#puppy-screen [data-pet-action="feed"]').evaluate((button) => button.classList.contains("wanted")), "and Feed glows again");
  }

  // Feed while a hand holds the ball: once the ball is thrown and brought
  // back, the puppy goes to its dinner by itself.
  {
    state = await t.until("settled", (value) => value.state === "idle" && value.puppy.hop === 0, 3000);
    const ball = state.rects.ball;
    const from = t.at(state, ball.x, ball.y);
    await t.press(2, from);
    await t.glide(2, t.line(from, { x: from.x + 30, y: from.y + 10 }, 6), 16);
    await t.until("the ball in a hand", (value) => value.state === "watch", 1500);
    await t.tapButton('#puppy-screen [data-pet-action="feed"]');
    state = await t.until("kibble poured", (value) => value.bowl.kibble === 10, 1000);
    assert.equal(state.state, "watch", "it keeps its eyes on the ball");
    const start = { x: from.x + 30, y: from.y + 10 };
    await t.glide(2, t.line(start, { x: start.x - 200, y: start.y - 150 }, 6), 12);
    await t.lift(2);
    await t.until("it fetches", (value) => value.log.slice(value.log.lastIndexOf("drop")).includes("puppy bring"), 8000);
    await t.until("then goes to its dinner", (value) => value.state === "eat", 9000);
    await t.until("and eats it all", (value) => value.bowl.kibble === 0 && value.state === "idle", 9000);
  }

  // A tap on the grass: it runs there.
  {
    state = await t.debug();
    const goal = { x: state.geo.right, y: state.geo.top + 4 };
    await t.tap(t.at(state, goal.x, goal.y));
    await t.until("it runs off", (value) => value.state === "go", 1000);
    await t.assertArt("puppy running");
    state = await t.until("it gets there", (value) => value.state === "idle", 5000);
    assert.ok(Math.hypot(state.puppy.x - goal.x, state.puppy.y - goal.y) < 4, "right where the tap was");
  }

  // A slow tap on the grass (a toddler's, 400 ms): all the way there.
  {
    state = await t.until("settled", (value) => value.state === "idle", 3000);
    const goal = { x: state.puppy.x < state.width / 2 ? state.geo.right : state.geo.left, y: (state.geo.top + state.geo.bottom) / 2 };
    const point = t.at(state, goal.x, goal.y);
    const mark = state.notes;
    await t.press(8, point);
    await wait(400);
    assert.ok(since(await t.debug(), mark).includes("lead"), "the grass, not the ball or the bowl");
    await t.lift(8);
    state = await t.until("it gets there", (value) => value.state === "idle", 6000);
    const off = Math.hypot(state.puppy.x - goal.x, state.puppy.y - goal.y);
    assert.ok(off < state.geo.unit * 0.8, `a slow tap takes it all the way (${Math.round(off)} px off)`);
  }

  // A resting finger leads it.
  {
    state = await t.debug();
    const spot = t.at(state, state.geo.left + 10, state.geo.bottom - 10);
    await t.press(3, spot);
    await t.until("it follows the finger", (value) => value.state === "follow", 1500);
    state = await t.until("it comes close", (value) => Math.abs(value.puppy.x - (spot.x - value.origin.left)) < value.geo.unit * 0.8, 5000);
    await t.lift(3);
    await t.until("and stops when the finger lifts", (value) => value.state === "idle", 1000);
  }

  // Left alone with the ball out of reach, it fetches it itself. Every
  // throw is chased, so the ball lies away only when the screen dims (or
  // the tab changes) mid-chase: everything stops where it is.
  {
    state = await t.until("settled", (value) => value.state === "idle" && !value.puppy.hasBall, 4000);
    const ball = state.rects.ball;
    const from = t.at(state, ball.x, ball.y);
    const far = t.at(state, state.puppy.x < state.width / 2 ? state.geo.right : state.geo.left, state.geo.top);
    await t.press(4, from);
    await t.glide(4, t.line(from, { x: from.x, y: from.y + 20 }, 4), 16);
    await t.until("the ball in a hand", (value) => value.state === "watch", 1500);
    await t.glide(4, t.line({ x: from.x, y: from.y + 20 }, far, 6), 12);
    await t.lift(4);
    // Dimmed mid-chase, in the same frame as the look.
    await t.page.waitForFunction(() => {
      const value = petBoards.puppy.debug();
      const away = Math.hypot(value.ball.x - value.puppy.x, value.ball.y - value.puppy.y) > value.geo.unit * 1.5;
      if (value.state === "chase" && away) showIdleDim();
      return !document.getElementById("idle-dim").hidden;
    }, null, { timeout: 6000, polling: "raf" });
    await t.wake();
    await t.page.waitForFunction(() => petBoards.puppy.debug().running);
    state = await t.debug();
    const away = Math.hypot(state.ball.x - state.puppy.x, state.ball.y - state.puppy.y);
    assert.ok(away > state.geo.unit, `the ball lies away after the dim (${Math.round(away)} px)`);
    assert.equal(state.state, "idle");
    await t.page.evaluate(() => petBoards.puppy.check("bored"));
    await t.until("bored, it goes for the ball", (value) => value.state === "chase" || value.state === "bring", 2000);
  }
  assert.deepEqual(t.errors, []);
  await t.context.close();
  console.log("puppy: hop, belly rub, fetch, kick, dinner, empty bowl, run, follow, fetch alone");
}

// The puppy in and out of its dog house, by hand and by tap.
async function checkDogHouse(browser) {
  // Every screen, side by side: the doorway is in sight and in reach.
  await Promise.all(VIEWPORTS.map(async (viewport) => {
    const t = await openPets(browser, viewport, "puppy");
    const { label } = viewport;
    let s = await t.until(`${label}: settled`, (v) => v.state === "idle" && v.puppy.hop === 0, 3000);
    const roof = t.at(s, s.house.x, Math.max(6, s.house.y - s.house.width * 0.8));
    const pup = t.at(s, s.rects.puppy.x, s.rects.puppy.y);
    await t.press(1, pup);
    await t.glide(1, t.line(pup, roof, 8), 16);
    await t.until(`${label}: carried, with the light on`, (v) => v.house.held && v.house.glow === 1 && !v.house.traveling, 2000);
    await t.assertArt(`${label}: carried to its house`);
    await t.lift(1);
    s = await t.until(`${label}: in its house`, (v) => v.house.inside && !v.house.traveling, 2000);
    assert.equal(s.look.need, "hunger");
    await wait(350);
    // Baby and grown, clean and dirty: nothing cut off, nothing in the way.
    for (const goodMs of [0, 1e13]) {
      await t.page.evaluate((ms) => petBoards.puppy.check("care", { needs: { hunger: 0.95, mud: ms ? 0.9 : 0, play: 0 }, goodMs: ms }), goodMs);
      await wait(150);
      await t.assertArt(`${label}: peeking out (${goodMs ? "grown" : "baby"})`);
      const boxes = await t.page.evaluate(() => {
        const box = (selector) => {
          const { left, top, right, bottom } = document.querySelector(`#puppy-screen ${selector}`).getBoundingClientRect();
          return { left, top, right, bottom };
        };
        return { stage: box(".pet-stage"), game: box(".pet-game"), bubble: box(".pet-thought span"), puppy: document.querySelector("#puppy-screen .pet-sprite.puppy").hidden };
      });
      assert.ok(boxes.puppy, `${label}: only its peeking self is drawn`);
      const half = s.house.width * 0.2;
      const foot = t.at(s, s.house.x, s.house.y);
      const face = { left: foot.x - half, right: foot.x + half, top: foot.y - s.house.width * 0.5, bottom: foot.y };
      const clear = (box) => box.right <= face.left || box.left >= face.right || box.bottom <= face.top || box.top >= face.bottom;
      assert.ok(clear(boxes.game), `${label}: the game's button is clear of the doorway ${JSON.stringify({ face, game: boxes.game })}`);
      assert.ok(clear(boxes.bubble), `${label}: the bubble is clear of its face ${JSON.stringify({ face, bubble: boxes.bubble })}`);
      assert.ok(face.left >= boxes.stage.left && face.top >= boxes.stage.top, `${label}: the doorway is on the stage`);
    }
    s = await t.until(`${label}: fast asleep`, (v) => v.house.asleep && !v.thought, 6000);
    await t.assertArt(`${label}: asleep`);
    await t.page.locator("#puppy-screen .pet-z").first().waitFor({ timeout: 3000 });
    const mark = s.notes;
    await t.tap(t.at(s, s.rects.puppy.x, s.rects.puppy.y));
    s = await t.until(`${label}: out it trots`, (v) => v.state === "idle" && !v.house.inside, 4000);
    assert.ok(since(s, mark).includes("puppy go"));
    assert.ok(s.puppy.y >= s.geo.top && s.puppy.x >= s.geo.left && s.puppy.x <= s.geo.right, `${label}: back on the grass`);
    assert.deepEqual(t.errors, []);
    await t.context.close();
  }));

  const t = await openPets(browser, TABLET, "puppy");
  let s = await t.until("settled", (v) => v.state === "idle" && v.puppy.hop === 0, 3000);
  const door = () => t.at(s, s.rects.puppy.x, s.rects.puppy.y);
  const house = () => t.at(s, s.house.x, s.house.y - s.house.width * 0.85);
  const settle = async () => { s = await t.until("settled", (v) => v.state === "idle" && v.puppy.hop === 0 && !v.house.traveling, 6000); };
  const inside = async (label) => { s = await t.until(label, (v) => v.house.inside && !v.house.traveling, 5000); };
  const goIn = async (label = "in by a tap on the house") => {
    await settle();
    await t.tap(house());
    await inside(label);
  };

  // A tap on the house: over it runs, and in, with a yip and a chime.
  await t.clearSounds();
  await t.tap(house());
  await t.until("it runs to its house", (v) => v.state === "toHouse", 1000);
  await inside("and goes in");
  assert.deepEqual((await t.sounds()).filter((name) => /yip|point/.test(name)), ["puppy.yip", "puppy.point 1"]);
  // A yawn, and it sleeps there, however long the ball lies about.
  await t.until("asleep", (v) => v.house.asleep, 5000);
  assert.equal((await t.sounds()).filter((name) => name === "puppy.yawn").length, 1);
  await t.page.evaluate(() => petBoards.puppy.check("bored"));
  await wait(700);
  s = await t.debug();
  assert.equal(s.state, "inside", "it stays in");
  // Another tab, the dim and a turn of the screen leave it asleep in there.
  await t.open("turtle");
  await t.clearSounds();
  await t.open("puppy");
  s = await t.debug();
  assert.ok(s.state === "inside" && s.house.asleep, "asleep after another tab");
  assert.ok(!(await t.sounds()).includes("puppy.yip"), "without a sound");
  await t.page.evaluate(() => showIdleDim());
  await t.wake();
  await t.page.waitForFunction(() => petBoards.puppy.debug().running);
  await t.page.setViewportSize({ width: TABLET.height, height: TABLET.width });
  s = await t.until("turned", (v) => v.width > v.height, 3000);
  assert.ok(s.state === "inside" && s.house.asleep, "asleep after a turn");
  assert.deepEqual([s.puppy.x, s.puppy.y], [s.house.x, s.house.y], "in the doorway where the house is now");
  await t.page.setViewportSize({ width: TABLET.width, height: TABLET.height });
  s = await t.until("turned back", (v) => v.width < v.height, 3000);

  // A tap on the roof lets it out too, and dragged out it stays where it is put.
  await t.tap(house());
  await t.until("out by a tap on the house", (v) => v.state === "go", 1000);
  await goIn();
  const spot = t.at(s, s.width * 0.3, s.height * 0.75);
  await t.press(2, door());
  await t.glide(2, t.line(door(), spot, 8), 16);
  await t.until("dragged out", (v) => v.house.held, 1000);
  await t.lift(2);
  await settle();
  assert.ok(Math.abs(s.puppy.x - s.width * 0.3) < 4 && s.puppy.y > s.height * 0.75, `where it was put ${JSON.stringify(s.puppy)}`);

  // A rub pets it, even one that runs on past its edge; well clear of it,
  // the puppy comes along.
  {
    const r = s.rects.puppy;
    const a = t.at(s, r.x - r.rx * 0.5, r.y);
    const b = t.at(s, r.x + r.rx * 1.3, r.y - 4);
    await t.press(3, a);
    await t.glide(3, t.line(a, b, 8), 16);
    await t.glide(3, t.line(b, a, 8), 16);
    assert.equal((await t.debug()).state, "petted", "a rub is not a pull");
    const far = t.at(s, r.x + r.rx * 2.2, r.y + 10);
    await t.glide(3, t.line(a, far, 10), 16);
    await t.until("taken along", (v) => v.house.held, 1000);
    // Two hands: the ball stays put, and Feed waits for it to be let go.
    await t.tapButton('#puppy-screen [data-pet-action="feed"]');
    s = await t.until("kibble poured while it is carried", (v) => v.bowl.kibble === 10, 1000);
    await wait(200);
    s = await t.debug();
    assert.ok(s.house.held, `dinner waits while it is carried ${JSON.stringify({ state: s.state, log: s.log.slice(-8) })}`);
    await t.lift(3);
    await t.until("then it eats", (v) => v.state === "eat", 6000);
    await t.until("all of it", (v) => v.bowl.kibble === 0 && v.state === "idle", 9000);
  }

  // A wobbly tap on it is still a tap.
  await settle();
  {
    const at = t.at(s, s.rects.puppy.x, s.rects.puppy.y);
    const mark = s.notes;
    await t.press(4, at);
    await t.shift(4, { x: at.x + 1, y: at.y - 8 });
    await wait(40);
    await t.lift(4);
    s = await t.until("it hops", (v) => v.puppy.hop > 4, 1000);
    assert.ok(since(s, mark).includes("tap puppy") && !since(s, mark).includes("grab puppy"));
  }

  // A touch lost over the house (the dim) puts it back where it was.
  await settle();
  {
    const was = s.puppy;
    const from = t.at(s, s.rects.puppy.x, s.rects.puppy.y);
    await t.press(5, from);
    await t.glide(5, t.line(from, house(), 8), 16);
    await t.until("over the house", (v) => v.house.held, 1000);
    await t.page.evaluate(() => showIdleDim());
    await t.lift(5);
    s = await t.debug();
    assert.ok(!s.house.inside && !s.house.held, "a lost touch puts nothing in");
    assert.ok(Math.hypot(s.puppy.x - was.x, s.puppy.y - was.y) < 2, "it is back where it was");
    await t.wake();
    await t.page.waitForFunction(() => petBoards.puppy.debug().running);
  }
  // And one lost pulling it out of the house leaves it in.
  await goIn();
  await t.press(6, door());
  await t.glide(6, t.line(door(), spot, 6), 16);
  await t.until("pulled out", (v) => v.house.held, 1000);
  await t.page.evaluate(() => showIdleDim());
  await t.lift(6);
  assert.equal((await t.debug()).state, "inside", "still its house");
  await t.wake();
  await t.page.waitForFunction(() => petBoards.puppy.debug().running);

  // What calls it brings it out: the grass, dinner, the ball, the hose, a
  // bath and Bones.
  s = await t.debug();
  await t.tap(t.at(s, s.geo.left + 10, s.geo.home.y));
  await t.until("called to the grass", (v) => v.state === "go", 1000);
  await goIn();
  await t.tapButton('#puppy-screen [data-pet-action="feed"]');
  await t.until("called to dinner", (v) => v.state === "eat", 5000);
  await t.until("dinner done", (v) => v.bowl.kibble === 0 && v.state === "idle", 9000);
  await goIn();
  await t.tap(t.at(s, s.rects.ball.x, s.rects.ball.y));
  await t.until("after the ball", (v) => v.log.slice(v.log.lastIndexOf("tap ball")).includes("puppy chase"), 1500);
  await goIn("in with the ball about");
  await t.tapButton('#puppy-screen [data-pet-action="hose"]');
  assert.equal((await t.debug()).state, "inside", "the hose alone doesn't fetch it");
  await t.press(7, t.at(s, s.geo.home.x, s.geo.home.y));
  await t.until("out to the water", (v) => v.state === "frolic", 2000);
  await t.lift(7);
  await t.tapButton('#puppy-screen [data-pet-action="hose"]');
  await goIn("in after the hose");
  await t.page.evaluate(() => petBoards.puppy.check("care", { needs: { mud: 0.95 } }));
  await t.until("Bath shows", (v) => v.shownButtons.includes("bath"), 2000);
  await wait(500);
  await t.tapButton('#puppy-screen [data-pet-action="bath"]');
  await t.until("into the tub", (v) => v.state === "bath", 4000);
  await t.until("clean", (v) => v.state === "idle", 12000);
  await goIn("in after the bath");
  await t.tapButton('#puppy-screen [data-pet-action="game"]');
  s = await t.until("out for Bones", (v) => v.game?.bone && !v.house.inside, 3000);
  // In the game the house and the puppy stay as they are.
  await t.tap(house());
  assert.ok(!["toHouse", "inside", "held"].includes((await t.debug()).state), "the house is not part of Bones");
  assert.deepEqual(t.errors, []);
  await t.context.close();
  console.log("doghouse: carried, tapped, asleep, petted, dragged out, called out, lost touches, tabs, turns and every screen");
}

async function checkTurtle(browser) {
  const t = await openPets(browser, TABLET, "turtle");
  let state = await t.debug();
  assert.ok(["hide", "peek"].includes(state.state), `it starts in its shell (${state.state})`);
  state = await t.until("it peeks out to say hello", (value) => value.state === "idle" && value.turtle.out === 1, 3000);
  assert.ok((await t.sounds()).includes("turtle.peek"), "a peek sound");

  // A tap: into the shell and out again.
  {
    await t.clearSounds();
    await t.tap(t.at(state, state.rects.turtle.x, state.rects.turtle.y));
    await t.until("it hides", (value) => value.state === "hide" && value.turtle.out < 0.05, 1000);
    await t.assertArt("turtle hidden");
    assert.ok((await t.sounds()).includes("turtle.hide"));
    await t.until("it peeks", (value) => value.state === "peek", 2500);
    await t.until("and comes out", (value) => value.state === "idle" && value.turtle.out === 1, 2500);
  }

  // Tapped again and again, it still comes out in the end.
  {
    await t.clearSounds();
    state = await t.debug();
    const point = t.at(state, state.rects.turtle.x, state.rects.turtle.y);
    const started = Date.now();
    for (let i = 0; i < 8; i += 1) {
      await t.tap(point);
      await wait(300);
    }
    const knocks = (await t.sounds()).filter((entry) => entry === "turtle.knock").length;
    assert.ok(knocks >= 4, `taps on the shell knock (${knocks})`);
    await t.until("it comes out however much it is tapped", (value) => value.state === "idle", 6000);
    assert.ok(Date.now() - started < 3500 + 1300 + 3000, "within the time limit");
  }

  // A stroke on the shell: a happy stretch.
  {
    state = await t.debug();
    const r = state.rects.turtle;
    const a = t.at(state, r.x - r.rx * 0.4, r.y - r.ry * 0.3);
    const b = t.at(state, r.x + r.rx * 0.2, r.y - r.ry * 0.3);
    await t.press(1, a);
    for (let i = 0; i < 6; i += 1) {
      await t.glide(1, t.line(a, b, 6), 20);
      await t.glide(1, t.line(b, a, 6), 20);
    }
    state = await t.until("it stretches up", (value) => value.state === "happy" && value.turtle.neck > 0.8, 1500);
    assert.equal(state.turtle.eyes, "happy");
    assert.ok(state.floats > 0, "hearts");
    await t.assertArt("turtle stretching");
    await t.lift(1);
    await t.until("then it goes back to idling", (value) => value.state === "idle", 3500);
  }

  // Feed: a leaf drops, and it is eaten in five bites.
  {
    await t.clearSounds();
    await t.tapButton('#turtle-screen [data-pet-action="feed"]');
    state = await t.until("a leaf falls", (value) => value.leaf.shown, 1000);
    await t.until("it lands and the turtle goes to it", (value) => value.state === "toLeaf", 3000);
    await t.until("it eats", (value) => value.state === "eat", 8000);
    await wait(500);
    await t.assertArt("turtle eating");
    state = await t.until("all of it", (value) => !value.leaf.shown && value.state === "happy", 8000);
    const munches = (await t.sounds()).filter((entry) => entry === "turtle.munch").length;
    assert.equal(munches, 5, "five bites");
    // A second Feed while a leaf is out adds no second leaf.
    await t.until("happy, then idle", (value) => value.state === "idle", 4000);
    await t.tapButton('#turtle-screen [data-pet-action="feed"]');
    await t.tapButton('#turtle-screen [data-pet-action="feed"]');
    state = await t.until("one leaf", (value) => value.leaf.shown, 1000);
    assert.equal(state.leaf.bites, 0);
    await t.until("eaten too", (value) => !value.leaf.shown, 14000);
    await t.until("idle again", (value) => value.state === "idle", 4000);
  }

  // A tap on the grass: it walks there.
  {
    state = await t.debug();
    const goal = t.at(state, state.turtle.x > state.width / 2 ? state.geo.left : state.geo.right, state.geo.bottom);
    await t.tap(goal);
    await t.until("it walks", (value) => value.state === "walk", 1000);
    await t.assertArt("turtle walking");
    await t.until("it gets there", (value) => value.state === "idle", 9000);
  }

  // A slow tap on the grass (400 ms): it walks all the way there, not just
  // the step it took while the finger was down.
  {
    state = await t.debug();
    const goal = { x: state.turtle.x > state.width / 2 ? state.geo.left : state.geo.right, y: (state.geo.top + state.geo.bottom) / 2 };
    const mark = state.notes;
    await t.press(8, t.at(state, goal.x, goal.y));
    await wait(360);
    const atLift = await t.debug();
    await t.lift(8);
    state = await t.until("it gets there", (value) => value.state === "idle", 12000);
    assert.ok(since(state, mark).includes("lead"), "the grass, not the leaf");
    // It stops beside the spot, its head to the finger, as a lead does.
    assert.ok(since(state, atLift.notes).includes("turtle walk"), `it walks on after the finger lifts: ${since(state, atLift.notes)}`);
    const before = Math.hypot(atLift.turtle.x - goal.x, atLift.turtle.y - goal.y);
    const after = Math.hypot(state.turtle.x - goal.x, state.turtle.y - goal.y);
    assert.ok(before - after > 20, `closer to the spot (${Math.round(before)} px at the lift, ${Math.round(after)} px after)`);
  }

  // A resting finger leads it.
  {
    state = await t.debug();
    const spot = t.at(state, state.turtle.x > state.width / 2 ? state.geo.left : state.geo.right, state.geo.top);
    await t.press(3, spot);
    await t.until("it follows", (value) => value.state === "follow", 1500);
    await t.until("it comes close and looks up", (value) => value.turtle.neck > 0.6, 9000);
    await t.lift(3);
    await t.until("and stops", (value) => value.state === "idle", 1000);
  }

  // Left alone, it wanders a little.
  await t.page.evaluate(() => petBoards.turtle.check("bored"));
  await t.until("it wanders", (value) => value.state === "walk", 1500);
  assert.deepEqual(t.errors, []);
  await t.context.close();
  console.log("turtle: hello, hide and peek, knocks, happy stretch, leaf, walk, follow, wander");
}

// The turtle's swim, watched every frame it is drawn in the water: under
// the water's top none of its colours shows as in the open air, nothing of
// it shows past the pond's edge or under a lily pad (not even faintly: a
// half-erased turtle once showed through the grass), and while it is under
// nothing of it is above the top; paddling, its shell and head are out.
// Also each state it goes through, how far in it has waded, and the
// bubbles. window.swimWatch has what was seen and what was wrong.
function watchSwim() {
  const board = petBoards.turtle;
  const screen = document.getElementById("turtle-screen");
  const hex = (color) => [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));
  // Its shell, plates, rim, skin, far skin and underside, as in the open air.
  const dry = ["#7DB55A", "#A7D37A", "#5E9A45", "#C3DD84", "#A5C46B", "#F2D98A"].map(hex);
  const isDry = (data, at) => dry.some(([r, g, b]) => Math.abs(data[at] - r) <= 6 && Math.abs(data[at + 1] - g) <= 6 && Math.abs(data[at + 2] - b) <= 6);
  const bad = [];
  const seen = { frames: 0, deepest: 0, wading: [], dryAbove: 0, paddleShown: 0, underShown: null, bubbles: 0, states: [] };
  const counted = new WeakSet();
  let stop = false;
  function look() {
    if (stop) return;
    requestAnimationFrame(look);
    const state = board.debug();
    if (!state.running || !state.swim) return;
    screen.querySelectorAll(".pet-bubble").forEach((bubble) => {
      if (counted.has(bubble)) return;
      counted.add(bubble);
      seen.bubbles += 1;
    });
    if (seen.states.at(-1) !== state.state) seen.states.push(state.state);
    const { swim, turtle, geo } = state;
    const level = Math.round(swim.wading * 10);
    if (!seen.wading.includes(level)) seen.wading.push(level);
    if (swim.drawn <= 0.5) return;
    seen.frames += 1;
    seen.deepest = Math.max(seen.deepest, swim.drawn);
    const canvas = screen.querySelector(".pet-sprite.turtle");
    const moved = canvas.style.transform.match(/translate3d\(([-\d.]+)px, ([-\d.]+)px/);
    const left = Number(moved[1]);
    const top = Number(moved[2]);
    const density = canvas.width / parseFloat(canvas.style.width);
    const data = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
    const { pond, pads } = geo;
    const surface = turtle.y;
    // Walking, it moves a few pixels between drawings.
    const slack = ["toPond", "walk"].includes(state.state) ? 8 : 3;
    const step = Math.max(1, Math.round(density));
    const wrong = {};
    const add = (what) => { wrong[what] = (wrong[what] || 0) + 1; };
    let dryAbove = 0;
    let above = 0;
    let under = 0;
    let shown = 0;
    for (let py = 0; py < canvas.height; py += step) {
      const y = top + py / density;
      for (let px = 0; px < canvas.width; px += step) {
        const at = (py * canvas.width + px) * 4;
        // Anything that shows at all; its own colours only where solid.
        if (data[at + 3] < 24) continue;
        const solid = data[at + 3] >= 200;
        if (solid) shown += 1;
        const x = left + px / density;
        if (y < surface - 2) {
          above += 1;
          if (solid && isDry(data, at)) dryAbove += 1;
          continue;
        }
        if (y <= surface + 2) continue;
        if (solid) under += 1;
        if (solid && isDry(data, at)) add("dry");
        if (Math.hypot((x - pond.x) / (pond.rx + slack), (y - pond.y) / (pond.ry + slack)) > 1) add("bank");
        if (pads.some((pad) => Math.hypot((x - pad.x) / (pad.r * 0.9), (y - pad.y) / (pad.r * 0.4)) < 1)) add("pad");
      }
    }
    if (state.state === "under") {
      if (above) wrong.above = above;
      seen.underShown = seen.underShown === null ? under : Math.min(seen.underShown, under);
    }
    if (state.state === "paddle") {
      seen.dryAbove = Math.max(seen.dryAbove, dryAbove);
      seen.paddleShown = Math.max(seen.paddleShown, shown);
    }
    if (Object.keys(wrong).length && bad.length < 8) bad.push({ state: state.state, drawn: Math.round(swim.drawn), surface: Math.round(surface), ...wrong });
  }
  look();
  window.swimWatch = { bad, seen, stop() { stop = true; } };
}

async function checkSwim(browser) {
  let tabletShare = 0;
  let phoneShare = 0;
  const SWIMMING = ["toPond", "paddle", "dive", "under", "surface"];
  const watched = (t) => t.page.evaluate(() => JSON.parse(JSON.stringify(window.swimWatch)));
  const t = await openPets(browser, TABLET, "turtle");
  let state = await t.until("it peeks out to say hello", (value) => value.state === "idle" && value.turtle.out === 1, 3000);
  await t.page.evaluate(watchSwim);

  // A tap on the pond: it walks down and wades in, paddles with its head
  // up, goes right under for a while with bubbles coming up, comes up and
  // climbs out.
  {
    const { pond } = state.geo;
    // How far into the water it is at each step it makes heard.
    await t.page.evaluate(() => {
      window.stepsAt = [];
      const set = petSounds.turtle;
      const step = set.step;
      set.step = (...args) => {
        window.stepsAt.push(petBoards.turtle.debug().swim.wading);
        return step(...args);
      };
    });
    await t.tap(t.at(state, pond.x + pond.rx * 0.55, pond.y - pond.ry * 0.4));
    await t.until("it heads for the water", (value) => value.state === "toPond", 800);
    state = await t.until("it wades in and paddles", (value) => value.state === "paddle", 9000);
    assert.equal(state.swim.wading, 1, "out where it swims");
    await t.clearSounds();
    state = await t.until("it goes under", (value) => value.state === "under", 3000);
    const down = state.swim.clock;
    await wait(300);
    await t.assertArt("turtle under the water");
    state = await t.until("it comes up again", (value) => value.state === "surface", 9000);
    const stayed = state.swim.clock - down;
    assert.ok(stayed >= 3.9, `it stays under a while (${stayed.toFixed(1)} s)`);
    assert.ok((await t.sounds()).includes("turtle.plip"), "a splash as it goes under");
    await t.until("it climbs out", (value) => value.state === "walk", 3000);
    state = await t.until("back on the grass", (value) => value.state === "idle", 8000);
    assert.ok(state.turtle.y >= state.geo.top && state.swim.wading === 0 && state.swim.dive === 0 && state.swim.drawn === 0, "dry on the grass");
    const steps = await t.page.evaluate(() => window.stepsAt);
    assert.ok(steps.some((wading) => wading < 0.2), `steps heard on the grass (${steps.length})`);
    assert.deepEqual(steps.filter((wading) => wading >= 0.2), [], "no steps heard in the water");
    const watch = await watched(t);
    assert.deepEqual(watch.bad, [], "in the water: tinted under its top, nothing past the bank or under a pad, all of it under when under");
    assert.deepEqual(watch.seen.states, ["idle", "toPond", "paddle", "dive", "under", "surface", "paddle", "walk", "idle"], "in, under, up and out");
    assert.ok(watch.seen.wading.length >= 6, `it walks in a step at a time (${watch.seen.wading})`);
    assert.ok(watch.seen.dryAbove > 400, `paddling, its shell and head are out of the water (${watch.seen.dryAbove})`);
    // Seen from the bank, water makes it look shallower: right under, it
    // still shows inside the pond, not hidden behind its front bank.
    const share = watch.seen.underShown / watch.seen.paddleShown;
    tabletShare = share;
    assert.ok(share > 0.3, `under, it still shows through the water (${watch.seen.underShown} of ${watch.seen.paddleShown} pixels paddling)`);
    assert.ok(watch.seen.bubbles >= 3, `bubbles come up (${watch.seen.bubbles})`);
  }

  // Left alone, now and then it goes for a swim by itself.
  {
    await t.page.evaluate(() => petBoards.turtle.check("bored", "swim"));
    await t.until("left alone, it goes for a swim", (value) => value.state === "toPond", 1500);
    await t.until("and goes under", (value) => value.state === "under", 9000);
  }

  // Feed while it is under: up it comes and out to the leaf.
  {
    await t.tapButton('#turtle-screen [data-pet-action="feed"]');
    await t.until("a leaf falls", (value) => value.leaf.shown, 1000);
    await t.until("up it comes for the leaf", (value) => value.state === "toLeaf", 3000);
    state = await t.until("it eats it on the grass", (value) => value.state === "eat", 9000);
    assert.ok(state.turtle.y >= state.geo.top && state.swim.dive === 0 && state.swim.drawn === 0, "dry, at the leaf");
    await t.until("all eaten", (value) => !value.leaf.shown, 6000);
    await t.until("and on with its day", (value) => value.state === "idle", 4000);
  }

  // A tap on it under the water brings it up.
  {
    await t.page.evaluate(() => petBoards.turtle.check("bored", "swim"));
    state = await t.until("under again", (value) => value.state === "under", 12000);
    const r = state.rects.turtle;
    await t.tap(t.at(state, r.x, r.y));
    await t.until("a tap on it brings it up", (value) => value.state === "surface", 800);
    await t.until("and out it climbs", (value) => value.state === "idle" && value.swim.wading === 0, 9000);
  }

  // Leaving the tab, or the screen dimming, while it is under: it is back
  // on the grass on return.
  for (const leave of ["tab", "dim"]) {
    await t.page.evaluate(() => petBoards.turtle.check("bored", "swim"));
    await t.until(`under (${leave})`, (value) => value.state === "under", 12000);
    if (leave === "tab") {
      await t.open("puppy");
      await t.open("turtle");
    } else {
      await t.page.evaluate(() => showIdleDim());
      await t.wake();
      await t.page.waitForFunction(() => petBoards.turtle.debug().running);
    }
    state = await t.debug();
    assert.ok(!SWIMMING.includes(state.state), `not swimming after the ${leave} (${state.state})`);
    assert.ok(state.turtle.y >= state.geo.top && state.swim.dive === 0 && state.swim.drawn === 0, `on the grass after the ${leave}`);
    await t.until("out of its shell", (value) => value.state === "idle", 4000);
  }
  assert.deepEqual(t.errors, []);
  await t.context.close();

  // On a phone the pond is small: still nothing past its edge or under a
  // lily pad.
  {
    const p = await openPets(browser, PHONE, "turtle");
    state = await p.until("it peeks out", (value) => value.state === "idle" && value.turtle.out === 1, 3000);
    await p.page.evaluate(watchSwim);
    const { pond } = state.geo;
    await p.tap(p.at(state, pond.x + pond.rx * 0.55, pond.y - pond.ry * 0.4));
    await p.until("phone: under", (value) => value.state === "under", 12000);
    await wait(1500);
    await p.assertArt("phone: turtle under the water");
    const watch = await watched(p);
    assert.deepEqual(watch.bad, [], "phone: in the water, tinted, inside the pond, under no pad");
    phoneShare = watch.seen.underShown / watch.seen.paddleShown;
    assert.ok(phoneShare > 0.3, `phone: under, it still shows (${watch.seen.underShown} of ${watch.seen.paddleShown} pixels paddling)`);
    assert.deepEqual(p.errors, []);
    await p.context.close();
  }
  console.log(`swim: under, ${Math.round(tabletShare * 100)}% of it shows as when paddling (phone ${Math.round(phoneShare * 100)}%)`);
  console.log("swim: a tap on the pond, or now and then alone: in it walks, paddles with its head up, goes right under a while with bubbles (tinted, inside the pond, under no lily pad) and climbs out; Feed or a tap brings it up; leaving or dimming puts it back on the grass");
}

async function checkFrog(browser) {
  const t = await openPets(browser, TABLET, "turtle");
  let state = await t.until("the turtle peeks out", (value) => value.state === "idle" && value.turtle.out === 1, 3000);
  const onPad = (value) => value.seats.some((seat) => Math.hypot(seat.x - value.frog.x, seat.y - value.frog.y) < 1);
  assert.equal(state.frog.state, "sit", "the frog sits");
  assert.ok(onPad(state), "on a lily pad");

  // A tap: its throat puffs with a ribbit, then it hops to another pad.
  {
    await t.clearSounds();
    const pad = state.frog.pad;
    const mark = state.notes;
    await t.tap(t.at(state, state.rects.frog.x, state.rects.frog.y));
    state = await t.until("it croaks", (value) => value.frog.state === "croak" && value.frog.sac > 0.5, 800);
    assert.equal(state.frog.eyes, "happy", "eyes shut happily as it croaks");
    await t.assertArt("frog croaking");
    assert.deepEqual((await t.sounds()).filter((entry) => entry.startsWith("turtle.")), ["turtle.ribbit"], "a ribbit");
    state = await t.until("it hops", (value) => value.frog.state === "hop" && value.frog.pose === "leap", 1500);
    await t.assertArt("frog in the air");
    // A tap on it in the air does nothing more.
    await t.tap(t.at(state, state.rects.frog.x, state.rects.frog.y));
    state = await t.until("it lands on another pad", (value) => value.frog.state === "sit", 1500);
    assert.notEqual(state.frog.pad, pad, "another pad");
    assert.ok(onPad(state), "and sits on it");
    assert.ok(await t.page.locator("#turtle-screen .pet-ripple").count() > 0, "rings on the water where it lands");
    const sounds = await t.sounds();
    assert.equal(sounds.filter((entry) => entry === "turtle.ribbit").length, 1, `one ribbit, none for the tap in the air: ${sounds}`);
    assert.ok(sounds.includes("turtle.plip"), "a plip as it lands");
    const notes = since(state, mark);
    assert.ok(notes.includes("tap frog"), `the taps were the frog's: ${notes}`);
    assert.ok(!notes.includes("turtle walk") && !notes.includes("lead"), `the turtle stays put: ${notes}`);
  }

  // Left alone, it hops by itself, without a ribbit.
  {
    await t.clearSounds();
    const pad = state.frog.pad;
    await t.page.evaluate(() => petBoards.turtle.check("frog bored"));
    await t.until("it hops by itself", (value) => value.frog.state === "hop", 1500);
    state = await t.until("and sits again", (value) => value.frog.state === "sit", 1500);
    assert.notEqual(state.frog.pad, pad, "on another pad");
    assert.ok(!(await t.sounds()).includes("turtle.ribbit"), "no ribbit unasked");
  }

  // Leaving the tab mid-hop lands it on its pad at once.
  {
    await t.tap(t.at(state, state.rects.frog.x, state.rects.frog.y));
    state = await t.until("it hops again", (value) => value.frog.state === "hop", 1500);
    const { to } = state.frog;
    await t.open("puppy");
    await t.open("turtle");
    state = await t.debug();
    assert.equal(state.frog.state, "sit", "sitting when the tab comes back");
    assert.ok(onPad(state), "on a pad, not in the air");
    assert.equal(state.frog.pad, to, "the pad it was hopping to");
  }
  assert.deepEqual(t.errors, []);
  await t.context.close();
  console.log("frog: on a pad, ribbit and hop, no second croak in the air, hops alone, lands when left");
}

// Where to tap or stroke each pet to talk to it, from its debug().
const TALK_TO = {
  puppy: (state) => state.rects.puppy,
  turtle: (state) => state.rects.turtle,
  kittens: (state) => state.rects.head,
};
const FOOD = { puppy: "kibble", turtle: "lettuce", kittens: "catfood" };
// Each pet's own need: [need, the button that helps, the bubble's icon].
const OWN_NEED = { puppy: ["mud", "bath", "bath"], turtle: ["chill", "sun", "sun"], kittens: ["play", "yarn", "yarn"] };

async function checkCare(browser) {
  // Pets with a button that appears when needed. The horse's always
  // available brush and two-step clean-up are exercised by checkHorse.
  for (const pet of Object.keys(OWN_NEED)) {
    const t = await openPets(browser, TABLET, pet);
    const key = `animal-sounds-${pet}-v1`;
    const saved = () => t.page.evaluate((name) => JSON.parse(localStorage.getItem(name)), key);
    let state = await t.until(`${pet}: care starts`, (value) => value.look?.need && (pet !== "turtle" || value.state === "idle"), 4000);

    // A new pet is hungry: its food in the bubble, and Feed breathing.
    assert.equal(state.look.need, "hunger", `${pet}: a new pet is hungry`);
    assert.equal(state.thought, FOOD[pet], `${pet}: the bubble shows its food`);
    assert.deepEqual(state.wanted, ["feed"], `${pet}: Feed breathes`);

    // A tap: how it is, in Randy's voice; a tap while it talks says nothing more.
    const target = TALK_TO[pet](state);
    await t.tap(t.at(state, target.x, target.y));
    await t.page.waitForFunction(() => window.spokenLog.length > 0, null, { timeout: 2000 });
    await t.tap(t.at(state, target.x, target.y));
    await wait(300);
    const said = await t.spoken();
    assert.equal(said.length, 1, `${pet}: one line, not cut short: ${said}`);
    assert.ok(said[0].startsWith(`audio/${pet}/hungry-`), `${pet}: it says it is hungry: ${said[0]}`);

    // Feed: it eats, and the bubble and the glow go.
    await wait(pet === "turtle" ? 3200 : 500);
    await t.tapButton(`#${pet}-screen [data-pet-action="feed"]`);
    state = await t.until(`${pet}: it is fed`, (value) => value.care.needs.hunger < 0.05, 15000);
    state = await t.until(`${pet}: nothing to ask for`, (value) => value.thought === null && value.wanted.length === 0, 4000);
    // Saved once the meal is over.
    await t.page.waitForFunction((name) => JSON.parse(localStorage.getItem(name))?.needs.hunger < 0.05, key, { timeout: 8000 });

    // Its own need: the bubble shows what helps, its button comes and breathes.
    const [need, button, icon] = OWN_NEED[pet];
    await t.page.evaluate(([name, values]) => petBoards[name].check("care", values), [pet, { needs: { [need]: 0.9 } }]);
    state = await t.until(`${pet}: ${need} shows`, (value) => value.thought === icon, 2000);
    assert.ok(state.shownButtons.includes(button), `${pet}: ${button} is there`);
    assert.deepEqual(state.wanted, [button], `${pet}: ${button} breathes`);
    await t.tapButton(`#${pet}-screen [data-pet-action="${button}"]`);
    state = await t.until(`${pet}: ${button} starts`, (value) => !value.shownButtons.includes(button), 2000);
    await wait(2500);
    await t.assertArt(`${pet} ${button}`);
    state = await t.until(`${pet}: ${button} helps`, (value) => value.care.needs[need] < 0.05, 20000);
    state = await t.until(`${pet}: and the bubble goes`, (value) => value.thought === null, 4000);

    // Stroking: the turtle's moss is scrubbed off, the mother's fur brushed.
    if (pet !== "puppy") {
      const furry = pet === "turtle" ? "moss" : "fluff";
      await t.page.evaluate(([name, values]) => petBoards[name].check("care", values), [pet, { needs: { [furry]: 0.9 } }]);
      state = await t.until(`${pet}: ${furry} shows`, (value) => value.thought === "brush", 2000);
      assert.deepEqual(state.wanted, [], `${pet}: no button for a stroke`);
      await t.assertArt(`${pet} ${furry}`);
      const r = pet === "turtle" ? state.rects.turtle : state.rects.body;
      const a = t.at(state, r.x - r.rx * 0.35, r.y - r.ry * 0.3);
      const b = t.at(state, r.x + r.rx * 0.25, r.y - r.ry * 0.3);
      await t.press(1, a);
      for (let i = 0; i < 14 && (await t.debug()).care.needs[furry] > 0.005; i += 1) {
        await t.glide(1, t.line(a, b, 6), 20);
        await t.glide(1, t.line(b, a, 6), 20);
      }
      await t.lift(1);
      // Gone (it starts creeping back at once, a hair at a time).
      state = await t.until(`${pet}: ${furry} is gone`, (value) => value.care.needs[furry] < 0.005 && value.thought === null, 3000);
    } else {
      // A puppy that wants to play: Bones breathes, and a fetch eases it.
      await t.page.evaluate(() => petBoards.puppy.check("care", { needs: { play: 0.9 } }));
      state = await t.until("puppy: it wants to play", (value) => value.thought === "bone", 2000);
      assert.deepEqual(state.wanted, ["game"], "puppy: Bones breathes");
      const ball = t.at(state, state.rects.ball.x, state.rects.ball.y);
      const to = { x: ball.x - 160, y: ball.y - 120 };
      await t.press(2, ball);
      await t.glide(2, t.line(ball, to, 6), 16);
      await t.lift(2);
      state = await t.until("puppy: a fetch eases it", (value) => value.care.needs.play < 0.6 && value.thought === null, 12000);
    }

    // Saved: a reload brings it back with its best, and hours away make it
    // hungrier.
    await t.page.evaluate(([name, values]) => petBoards[name].check("care", values), [pet, { best: 4, needs: { hunger: 0 } }]);
    // The page saves its pet as it goes, so the six hours are taken off as
    // the next page starts, before the app reads it.
    await t.context.addInitScript((name) => {
      if (sessionStorage.getItem("aged")) return;
      sessionStorage.setItem("aged", "1");
      const pet = JSON.parse(localStorage.getItem(name));
      // Born before then too: a save cannot be older than its pet.
      pet.updatedAt -= 6 * 3600 * 1000;
      pet.bornAt -= 6 * 3600 * 1000;
      localStorage.setItem(name, JSON.stringify(pet));
    }, key);
    await t.page.reload();
    await t.page.locator(".tile").first().waitFor();
    await t.wake();
    await t.open(pet);
    state = await t.debug();
    assert.equal(state.care.best, 4, `${pet}: its best comes back`);
    assert.equal(await t.page.locator(`#${pet}-screen .pet-game-best`).textContent(), "4", `${pet}: on the game's badge`);
    const perHour = { puppy: 1 / 10, turtle: 1 / 24, kittens: 1 / 10 }[pet];
    assert.ok(Math.abs(state.care.needs.hunger - 6 * perHour) < 0.02, `${pet}: six hours hungrier (${state.care.needs.hunger})`);

    // It grows with care.
    const before = pet === "kittens" ? state.kittens[0].hit.r : TALK_TO[pet](state).rx;
    await t.page.evaluate((name) => petBoards[name].check("care", { goodMs: 400 * 24 * 3600 * 1000 }), pet);
    await wait(1500);
    state = await t.debug();
    const after = pet === "kittens" ? state.kittens[0].hit.r : TALK_TO[pet](state).rx;
    assert.equal(state.look.stage, "grown", `${pet}: grown up`);
    assert.ok(after > before * 1.1, `${pet}: bigger (${Math.round(before)} to ${Math.round(after)})`);
    await t.assertArt(`${pet} grown`);
    assert.deepEqual(t.errors, []);
    await t.context.close();
  }
  console.log("care: hungry and fed, Bath, Sun and Yarn, scrubbing and brushing, fetch for play, talk, saved and restored, growing");
}

// Each game's target: where to tap it, or null while there is none.
const TARGET = {
  horse: (state) => state.game?.target,
  puppy: (state) => state.game?.bone ? { x: state.game.bone.x, y: state.game.bone.y - 20 } : null,
  turtle: (state) => state.game?.fly && !state.game.fly.leaving ? state.game.fly : null,
  kittens: (state) => {
    const up = state.game?.up;
    if (!up || up.tapped || up.missed || state.kittens[up.index].pop < 0.9) return null;
    return state.kittens[up.index].hit;
  },
};

async function checkGames(browser) {
  for (const pet of PETS) {
    const t = await openPets(browser, TABLET, pet);
    await wait(pet === "turtle" ? 2500 : 600);
    const visibility = (selector) => t.page.locator(selector).evaluate((element) => getComputedStyle(element).visibility);
    await t.tapButton(`#${pet}-screen [data-pet-action="game"]`);
    let state = await t.until(`${pet}: a target comes`, (value) => Boolean(TARGET[pet](value)), 4000);
    assert.ok((await t.spoken()).includes(`audio/${pet}/game-start.mp3`), `${pet}: how to play`);
    assert.equal(await visibility(`#${pet}-screen [data-pet-action="feed"]`), "hidden", `${pet}: Feed steps aside`);
    assert.equal(await visibility(`#${pet}-screen [data-pet-action="game"]`), "hidden", `${pet}: the game's button steps aside`);
    assert.ok(await t.page.locator(`#${pet}-screen .pet-score`).isVisible(), `${pet}: the score shows`);
    await t.assertArt(`${pet} game`);
    // A catch counts aloud (a bone is dug up a dig at a time).
    const spot = TARGET[pet](state);
    for (let dig = 0; dig < (pet === "puppy" ? state.game.bone.need : 1); dig += 1) {
      await t.tap(t.at(state, spot.x, spot.y));
      await wait(120);
    }
    state = await t.until(`${pet}: one`, (value) => value.game?.score === 1, 5000);
    assert.ok((await t.spoken()).includes("audio/fish/count-1.mp3"), `${pet}: "One!"`);
    assert.equal(await t.page.locator(`#${pet}-screen .pet-score output`).textContent(), "1");
    // The next one is left: the game ends with the score and a new best.
    state = await t.until(`${pet}: the game ends`, (value) => !value.game, 15000);
    const results = t.page.locator(`#${pet}-screen .pet-results`);
    assert.ok(await results.isVisible(), `${pet}: the results show`);
    assert.equal(await results.locator("strong").textContent(), "1");
    assert.equal(await results.locator(".pet-best").textContent(), "Best 1");
    assert.ok(await results.evaluate((element) => element.classList.contains("new-best")), `${pet}: a star for a new best`);
    assert.ok((await t.spoken()).includes("audio/fish/rings-best.mp3"), `${pet}: "New high score!"`);
    assert.equal(await t.page.locator(`#${pet}-screen .pet-game-best`).textContent(), "1", `${pet}: the best on the badge`);
    assert.equal((await t.page.evaluate((name) => JSON.parse(localStorage.getItem(`animal-sounds-${name}-v1`)), pet)).best, 1, `${pet}: the best is saved`);
    await t.page.waitForFunction((name) => !document.getElementById(`${name}-screen`).classList.contains("pet-game-on"), pet, { timeout: 4000 });
    assert.equal(await visibility(`#${pet}-screen [data-pet-action="feed"]`), "visible", `${pet}: Feed comes back`);
    // Left mid-game: it ends quietly.
    await t.tapButton(`#${pet}-screen [data-pet-action="game"]`);
    await t.until(`${pet}: a target comes again`, (value) => Boolean(TARGET[pet](value)), 4000);
    await t.open(pet === "puppy" ? "kittens" : "puppy");
    await t.open(pet);
    state = await t.debug();
    assert.equal(state.game, null, `${pet}: the game ended`);
    assert.ok(!(await results.isVisible()), `${pet}: no results after leaving`);
    assert.ok(!(await t.page.locator(`#${pet}-screen`).evaluate((element) => element.classList.contains("pet-game-on"))), `${pet}: the buttons are back`);
    assert.deepEqual(t.errors, []);
    await t.context.close();
  }
  console.log("games: Bones, Flies, Peekaboo and Ride start, count, end with the best, save it, and end quietly when left");
}

async function checkBones(browser) {
  const t = await openPets(browser, TABLET, "puppy");
  await wait(600);
  await t.tapButton('#puppy-screen [data-pet-action="game"]');
  let state = await t.until("a bone pokes out", (value) => Boolean(value.game?.bone), 4000);
  const bone = state.game.bone;
  assert.equal(bone.need, 3, "the first bone takes three digs");
  await t.assertArt("bone poking out");
  const spot = t.at(state, bone.x, bone.y - 20);

  // One dig: up a step, with earth and a scoop, and the puppy comes to dig.
  await t.clearSounds();
  await t.tap(spot);
  state = await t.until("up a step", (value) => value.game.bone.digs === 1 && value.game.bone.out > 0.3, 1000);
  assert.ok((await t.sounds()).includes("puppy.scoop"), "a scoop");
  assert.ok(state.floats >= 3, `earth flies (${state.floats} floats)`);
  assert.ok(["toBone", "dig"].includes(state.state), `the puppy comes to dig (${state.state})`);
  assert.equal(state.game.score, 0, "not dug up yet");

  // Left alone, it stays as dug: never sinking, never gone, and a ring shows
  // where to dig. (The old bone sank and ended the game in under 5 s.)
  await wait(5000);
  state = await t.debug();
  assert.ok(state.game, "still playing after 5 s");
  assert.equal(state.game.bone.digs, 1, "still one dig");
  assert.ok(Math.abs(state.game.bone.out - 1 / 3) < 0.01, `as far up as it was (${state.game.bone.out})`);
  assert.ok(state.log.slice(-6).every((note) => !note.startsWith("game over")), "no game over");
  await t.until("a ring where to dig", (value) => value.floats >= 1, 1500);
  await t.assertArt("bone a third dug");

  // A rub digs too: back and forth over it until it pops out.
  await t.clearSounds();
  const a = { x: spot.x - 30, y: spot.y };
  const b = { x: spot.x + 30, y: spot.y };
  await t.press(1, a);
  for (let stroke = 0; stroke < 12; stroke += 1) {
    state = await t.debug();
    if (state.game.score === 1) break;
    await t.glide(1, t.line(stroke % 2 ? b : a, stroke % 2 ? a : b, 6), 16);
  }
  await t.lift(1);
  state = await t.until("rubbed out", (value) => value.game.score === 1, 1500);
  assert.ok((await t.sounds()).filter((entry) => entry === "puppy.scoop").length >= 2, "a scoop for each rub's dig");

  // The next two take three digs, then the third a dig more.
  for (const need of [3, 4]) {
    state = await t.until("the next bone", (value) => value.game.bone && value.game.bone.digs === 0, 4000);
    assert.equal(state.game.bone.need, need, `the next takes ${need}`);
    const next = t.at(state, state.game.bone.x, state.game.bone.y - 20);
    const score = state.game.score;
    for (let dig = 1; dig < need; dig += 1) {
      await t.tap(next);
      await wait(120);
    }
    await t.until("nearly out", (value) => value.game.bone.out > (need - 1) / need - 0.02, 1000);
    await t.assertArt("bone nearly out");
    await t.tap(next);
    state = await t.until("dug up", (value) => value.game.score === score + 1, 1000);
  }

  // No more digging: the game ends 7 s after the last dig, not before.
  state = await t.until("one more bone", (value) => Boolean(value.game?.bone), 4000);
  await wait(5500);
  state = await t.debug();
  assert.ok(state.game, "still on 5.5 s after the last dig");
  state = await t.until("over after a while", (value) => !value.game, 4000);
  assert.ok(state.log.includes("game over 3"), `three bones: ${state.log.slice(-3)}`);
  assert.ok(await t.page.locator("#puppy-screen .pet-results").isVisible(), "the results show");
  assert.deepEqual(t.errors, []);
  await t.context.close();
  console.log("bones: each dig brings the bone up a step, it never sinks, a rub digs too, the digs grow, and the game ends after a while with no digging");
}

// Bones comes up all over the yard: twelve bones dug up in a row on a
// tablet, a phone and a sideways phone.
async function checkBoneSpots(browser) {
  const PHONE_SIDEWAYS = { label: "phone sideways", width: 800, height: 412 };
  for (const viewport of [TABLET, PHONE, PHONE_SIDEWAYS]) {
    const t = await openPets(browser, viewport, "puppy");
    const label = viewport.label;
    await wait(600);
    await t.tapButton('#puppy-screen [data-pet-action="game"]');
    const spots = [];
    let state;
    while (spots.length < 12) {
      state = await t.until(`${label}: bone ${spots.length + 1}`, (value) => value.game?.bone && value.game.bone.digs === 0, 4000);
      const { bone } = state.game;
      const L = state.geo.unit;
      const tapAt = { x: bone.x, y: bone.y - L * 0.12 };
      const dish = state.rects.bowl;
      const body = state.rects.puppy;
      const inside = (point, rect, grow) => ((point.x - rect.x) / (rect.rx + grow)) ** 2 + ((point.y - rect.y) / (rect.ry + grow)) ** 2 <= 1;
      // Never on the bowl, and never where the puppy stands.
      assert.ok(!inside(tapAt, dish, Math.max(L * 0.35, 44) * 0.8), `${label}: bone ${spots.length + 1} is clear of the bowl ${JSON.stringify({ bone, dish })}`);
      assert.ok(!inside(tapAt, body, 0), `${label}: bone ${spots.length + 1} is not under the puppy ${JSON.stringify({ bone, body })}`);
      await t.assertArt(`${label} bone ${spots.length + 1}`);
      spots.push({ x: bone.x, y: bone.y });
      const score = state.game.score;
      const point = t.at(state, tapAt.x, tapAt.y);
      for (let dig = 0; dig < bone.need; dig += 1) {
        await t.tap(point);
        await wait(130);
      }
      await t.until(`${label}: bone ${spots.length} dug up`, (value) => value.game?.score === score + 1, 1500);
    }
    const L = state.geo.unit;
    // Each bone well away from the one before (the old picker put six in a
    // row on one spot on the tablet).
    spots.slice(1).forEach((spot, index) => {
      const gap = Math.hypot(spot.x - spots[index].x, spot.y - spots[index].y) / L;
      assert.ok(gap >= 0.6, `${label}: bone ${index + 2} is well away from bone ${index + 1} (${gap.toFixed(2)} units)`);
    });
    // All over the grass, cut into quarters and ninths.
    const grass = { top: state.geo.horizon, bottom: state.height, width: state.width };
    const cut = (n, value) => Math.min(n - 1, Math.max(0, Math.floor(n * value)));
    const spreadOf = (list) => {
      const across = list.map((spot) => spot.x / grass.width);
      const down = list.map((spot) => (spot.y - grass.top) / (grass.bottom - grass.top));
      return {
        quarters: new Set(list.map((spot, index) => `${cut(2, across[index])},${cut(2, down[index])}`)).size,
        ninths: new Set(list.map((spot, index) => `${cut(3, across[index])},${cut(3, down[index])}`)).size,
        across: [Math.min(...across), Math.max(...across)].map((v) => +v.toFixed(2)),
        down: [Math.min(...down), Math.max(...down)].map((v) => +v.toFixed(2)),
      };
    };
    // The twelve dug up: one in every quarter of the yard, and no two at
    // nearly the same spot (a picker that takes the first clear spot, or
    // the old grid of parts, puts two of a dozen within a fifth of a unit
    // most games).
    const played = spreadOf(spots);
    assert.equal(played.quarters, 4, `${label}: bones in every quarter of the yard ${JSON.stringify(played)}`);
    const closest = (list, span) => {
      let near = Infinity;
      list.forEach((spot, index) => list.slice(index + 1, index + span).forEach((other) => {
        near = Math.min(near, Math.hypot(spot.x - other.x, spot.y - other.y) / L);
      }));
      return +near.toFixed(2);
    };
    played.closest = closest(spots, 12);
    assert.ok(played.closest >= 0.2, `${label}: no two of the twelve bones at nearly the same spot ${JSON.stringify(played)}`);
    // Ninety more in a row, from the picker itself, with the puppy at home
    // in the middle of the yard (where it stands after the game depends on
    // where the bones were, and a puppy at the front with the bowl and the
    // ball beside it can leave no room in the front row): they reach near
    // both sides, the back and the front (the old picker kept to the middle
    // half of the tablet's width). How many ninths of the yard they reach
    // is shown, not checked: the bowl and the puppy can take whole ninths
    // of a phone's yard.
    const picks = await t.page.evaluate(() => {
      const before = petBoards.puppy.debug().puppy;
      const result = petBoards.puppy.check("bone-spots", 90, true);
      const after = petBoards.puppy.debug().puppy;
      return { ...result, moved: before.x !== after.x || before.y !== after.y };
    });
    const many = picks.spots;
    const picked = spreadOf(many);
    picked.closest = closest(many, 12);
    assert.ok(picked.closest >= 0.15, `${label}: no two of any twelve picked bones in a row at nearly the same spot ${JSON.stringify(picked)}`);
    assert.ok(picked.across[0] < 0.2 && picked.across[1] > 0.8, `${label}: bones come up near both sides of the yard ${JSON.stringify(picked)}`);
    assert.ok(picked.down[0] < 0.3 && picked.down[1] > 0.85, `${label}: bones come up near the back and the front of the yard ${JSON.stringify(picked)}`);
    many.slice(1).forEach((spot, index) => {
      const gap = Math.hypot(spot.x - many[index].x, spot.y - many[index].y) / L;
      assert.ok(gap >= 0.6, `${label}: picked bone ${index + 2} is well away from the one before (${gap.toFixed(2)} units)`);
    });
    const inside = (point, rect, grow) => ((point.x - rect.x) / (rect.rx + grow)) ** 2 + ((point.y - rect.y) / (rect.ry + grow)) ** 2 <= 1;
    many.forEach((spot, index) => {
      const tapAt = { x: spot.x, y: spot.y - L * 0.12 };
      assert.ok(!inside(tapAt, picks.bowl, Math.max(L * 0.35, 44) * 0.8), `${label}: picked bone ${index + 1} is clear of the bowl ${JSON.stringify({ spot, bowl: picks.bowl })}`);
      assert.ok(!inside(tapAt, picks.puppy, 0), `${label}: picked bone ${index + 1} is not under the puppy ${JSON.stringify({ spot, puppy: picks.puppy })}`);
    });
    assert.equal(picks.moved, false, `${label}: the puppy is left where it stood`);
    console.log(`  ${label}: played ${JSON.stringify(played)}, picked ${JSON.stringify(picked)}`);
    assert.deepEqual(t.errors, []);
    await t.context.close();
  }
  console.log("bone-spots: bones come up all over the yard, each well away from the last and no two of a dozen close, never on the bowl or under the puppy");
}

// The food sits in the bowl: measured at every kibble count, from full to
// empty, on every screen.
async function checkBowl(browser) {
  for (const viewport of VIEWPORTS) {
    const t = await openPets(browser, viewport, "puppy");
    const label = viewport.label;
    const { levels, kibble: FULL } = await t.page.evaluate(() => petBoards.puppy.check("bowl"));
    const at = (kibble) => levels.find((level) => level.kibble === kibble);
    const brief = JSON.stringify(levels.map(({ kibble, food, cover }) => [kibble, food, cover]));
    // Nothing over the bowl's front rim or sides, at any level.
    levels.forEach((level) => assert.equal(level.spill, 0, `${label}: ${level.kibble} kibble stays inside the bowl (${level.spill} px outside)`));
    // Full, it fills the bowl and heaps up over the rim.
    assert.ok(at(FULL).cover >= 0.97, `${label}: a full bowl is filled, none of its inside showing (${at(FULL).cover})`);
    assert.ok(at(FULL).overRim > 0, `${label}: a full bowl heaps up over the rim`);
    // Under two thirds full, it sits down in the bowl, below the rim.
    levels.filter((level) => level.kibble <= Math.floor(FULL * 0.6)).forEach((level) => {
      assert.equal(level.aboveMouth, 0, `${label}: ${level.kibble} kibble sits down in the bowl (${level.aboveMouth} px above it)`);
    });
    // Every bite takes some away, and the inside shows as it empties.
    levels.slice(1).forEach((level, index) => {
      assert.ok(level.food < levels[index].food, `${label}: less food at ${level.kibble} than at ${levels[index].kibble} ${brief}`);
    });
    assert.ok(at(1).food > 0 && at(0).food === 0, `${label}: the last piece shows, then none ${brief}`);
    assert.ok(at(1).cover < 0.6, `${label}: nearly empty, the bowl's inside shows behind the food (${at(1).cover})`);
    assert.deepEqual(t.errors, []);
    await t.context.close();
  }
  console.log("bowl: the food sits in the bowl at every level, heaped when full, going down as it is eaten, never over the rim");
}

// Close-ups of the animals (each drawn as the game draws it, made bigger):
// every patch of a marking colour (spots, socks, bibs, white paws, a pale
// belly) and the pads on an upturned sole, measured. A patch is irregular
// when the pixels it has and the ellipse with its own spread (same middle,
// size and lean) differ by a good share of its area: a plain oval stuck on
// (as the old spots, paws and bib were) differs by almost nothing.
async function checkMarkings(browser) {
  const IRREGULAR = 0.08;
  const t = await openPets(browser, TABLET, "puppy");
  // Each patch of a marking colour as drawn, and how far it is from an
  // oval: the share of its pixels that differ from the ellipse with the same
  // spread. A small free spot shows its shape this way; a big oval partly
  // hidden under a leg or an ear does not, so the drawing is watched too:
  // any marking colour filled as one plain oval (of at least minOval square
  // pixels) is listed in ovals.
  const measure = (name, args, colors, minArea, styles = [], minOval = 300) => t.page.evaluate(({ name, args, colors, minArea, styles, minOval }) => {
    const proto = CanvasRenderingContext2D.prototype;
    const saved = {};
    let path = [];
    const ovals = [];
    const watch = (method, note) => {
      saved[method] = proto[method];
      proto[method] = function watched(...values) {
        note(this, values);
        return saved[method].apply(this, values);
      };
    };
    watch("beginPath", () => { path = []; });
    for (const method of ["lineTo", "bezierCurveTo", "quadraticCurveTo", "arcTo", "rect", "roundRect"]) watch(method, () => path.push("line"));
    const oval = (ctx, rx, ry, from, to) => {
      const m = ctx.getTransform();
      path.push(Math.abs(to - from) >= Math.PI * 1.9 ? { oval: Math.PI * rx * ry * Math.abs(m.a * m.d - m.b * m.c) } : "line");
    };
    watch("ellipse", (ctx, [, , rx, ry, , from, to]) => oval(ctx, rx, ry, from, to));
    watch("arc", (ctx, [, , r, from, to]) => oval(ctx, r, r, from, to));
    watch("fill", (ctx) => {
      const style = String(ctx.fillStyle).toLowerCase();
      if (!styles.includes(style) || path.length !== 1 || !path[0].oval || path[0].oval < minOval) return;
      ovals.push({ style, area: Math.round(path[0].oval) });
    });
    let canvas;
    try {
      canvas = petBoards[name].check("portrait", ...args);
    } finally {
      Object.assign(proto, saved);
    }
    const { width: w, height: h } = canvas;
    const data = canvas.getContext("2d").getImageData(0, 0, w, h).data;
    const out = [];
    for (const color of colors) {
      const rgb = typeof color === "string" ? [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16)) : color;
      const mask = new Uint8Array(w * h);
      for (let index = 0; index < w * h; index += 1) {
        const at = index * 4;
        if (data[at + 3] > 250 && Math.abs(data[at] - rgb[0]) <= 3 && Math.abs(data[at + 1] - rgb[1]) <= 3 && Math.abs(data[at + 2] - rgb[2]) <= 3) mask[index] = 1;
      }
      const seen = new Uint8Array(w * h);
      for (let start = 0; start < w * h; start += 1) {
        if (!mask[start] || seen[start]) continue;
        const pixels = [];
        const stack = [start];
        seen[start] = 1;
        while (stack.length) {
          const index = stack.pop();
          pixels.push(index);
          const x = index % w;
          for (const next of [x > 0 ? index - 1 : -1, x < w - 1 ? index + 1 : -1, index - w, index + w]) {
            if (next >= 0 && next < w * h && mask[next] && !seen[next]) {
              seen[next] = 1;
              stack.push(next);
            }
          }
        }
        if (pixels.length < minArea) continue;
        // The ellipse with the patch's spread: for a filled ellipse, each
        // half axis is twice the spread along it.
        let mx = 0;
        let my = 0;
        pixels.forEach((index) => { mx += index % w; my += Math.floor(index / w); });
        mx /= pixels.length;
        my /= pixels.length;
        let xx = 0;
        let yy = 0;
        let xy = 0;
        pixels.forEach((index) => {
          const dx = (index % w) - mx;
          const dy = Math.floor(index / w) - my;
          xx += dx * dx;
          yy += dy * dy;
          xy += dx * dy;
        });
        xx /= pixels.length;
        yy /= pixels.length;
        xy /= pixels.length;
        const det = xx * yy - xy * xy;
        const inside = (x, y) => {
          const dx = x - mx;
          const dy = y - my;
          return (yy * dx * dx - 2 * xy * dx * dy + xx * dy * dy) / det <= 4;
        };
        const own = new Set(pixels);
        let differ = 0;
        pixels.forEach((index) => { if (!inside(index % w, Math.floor(index / w))) differ += 1; });
        const reach = Math.ceil(2 * Math.sqrt(Math.max(xx, yy)) * 1.5) + 2;
        for (let y = Math.max(0, Math.floor(my - reach)); y <= Math.min(h - 1, my + reach); y += 1) {
          for (let x = Math.max(0, Math.floor(mx - reach)); x <= Math.min(w - 1, mx + reach); x += 1) {
            if (inside(x, y) && !own.has(y * w + x)) differ += 1;
          }
        }
        out.push({ color: String(color), area: pixels.length, at: [Math.round(mx), Math.round(my)], irregular: +(differ / pixels.length).toFixed(3) });
      }
    }
    return { patches: out, ovals };
  }, { name, args, colors, minArea, styles: styles.map((style) => style.toLowerCase()), minOval });
  // The colour a see-through spot makes over the skin under it.
  const over = (skin, spot, alpha) => [1, 3, 5].map((at, c) => Math.round(spot[c] * alpha + parseInt(skin.slice(at, at + 2), 16) * (1 - alpha)));
  const turtleSpots = "rgba(94, 140, 60, 0.45)";
  const frogSpots = "rgba(62, 120, 44, 0.55)";
  // [pet, label, portrait, colours as drawn, least patch, patches at least,
  // fill styles of its markings, socks and paws]
  const subjects = [
    ["puppy", "puppy standing", [{}, 3], ["#C98A4B", "#FFF4DE"], 150, 7, ["#C98A4B", "#FFF4DE"]],
    ["puppy", "puppy sitting", [{ sit: 1 }, 3], ["#C98A4B", "#FFF4DE"], 150, 7, ["#C98A4B", "#FFF4DE"]],
    ["puppy", "puppy on its back", [{ rolled: true, sit: 1 }, 3], ["#C98A4B", "#FFF4DE"], 150, 5, ["#C98A4B", "#FFF4DE"]],
    ["kittens", "the mother", ["mother", { zoom: 2 }], ["#FFFFFF"], 400, 5, ["#FFFFFF"]],
    ["kittens", "a kitten sitting", ["sit:0", { zoom: 4 }], ["#FFE6C9"], 150, 6, ["#FFE6C9", "#D9823B"]],
    ["kittens", "a kitten drinking", ["nurse:0", { zoom: 4 }], ["#FFE6C9"], 150, 3, ["#FFE6C9", "#D9823B"]],
    ["kittens", "a kitten asleep", ["sleep:0", { zoom: 4 }], ["#FFE6C9"], 150, 2, ["#FFE6C9", "#D9823B"]],
    // (Its Christmas hat covers one of its eight.)
    ["turtle", "the turtle", ["turtle", {}, 3], [over("#C3DD84", [94, 140, 60], 0.45)], 150, 7, [turtleSpots]],
    ["turtle", "the frog", ["frog", {}, 12], [over("#6CC04A", [62, 120, 44], 0.55)], 150, 5, [frogSpots]],
    ["turtle", "the frog leaping", ["frog", { pose: "leap" }, 12], [over("#6CC04A", [62, 120, 44], 0.55)], 150, 4, [frogSpots]],
  ];
  const report = [];
  for (const [pet, label, args, colors, minArea, least, styles] of subjects) {
    await t.open(pet);
    const { patches, ovals } = await measure(pet, args, colors, minArea, styles);
    assert.ok(patches.length >= least, `${label}: its markings are there (${patches.length} patches)`);
    assert.deepEqual(patches.filter((patch) => patch.irregular < IRREGULAR), [], `${label}: no marking is a plain oval stuck on`);
    assert.deepEqual(ovals, [], `${label}: no marking, sock or paw is drawn as one plain oval`);
    report.push(`${label} ${patches.length} (least ${Math.min(...patches.map((patch) => patch.irregular)).toFixed(2)})`);
  }
  // Pads: on each of the puppy's four upturned soles (a main pad and four
  // toes), and on a kitten's paw raised to bat.
  await t.open("puppy");
  const { patches: soles } = await measure("puppy", [{ rolled: true, sit: 1 }, 3], ["#8E5A3C"], 20);
  assert.ok(soles.length >= 18, `the puppy's upturned soles show their pads (${soles.length} of 20)`);
  await t.open("kittens");
  const { patches: paw } = await measure("kittens", ["sit:1", { pose: { bat: 1, batSide: 1 }, zoom: 4 }], ["#EE9AA8"], 12);
  assert.ok(paw.length >= 5, `a batting kitten's paw shows its pads (${paw.length} of 5)`);
  assert.deepEqual(t.errors, []);
  await t.context.close();
  console.log(`markings: no spot, patch or paw is a plain oval stuck on, or drawn as one: ${report.join(", ")}; pads on the soles (${soles.length}) and a batting paw (${paw.length})`);
}

async function checkKittens(browser) {
  const t = await openPets(browser, TABLET, "kittens");
  let state = await t.debug();
  assert.deepEqual(state.kittens.map((kitten) => kitten.state), ["nurse", "nurse", "nurse"], "all three drink");
  await t.assertArt("kittens drinking");

  // A tap on a kitten: it lets go, mews and goes back.
  {
    await t.clearSounds();
    const kitten = state.kittens[1];
    await t.tap(t.at(state, kitten.hit.x, kitten.hit.y));
    state = await t.until("it mews", (value) => value.kittens[1].state === "mew", 800);
    assert.ok((await t.sounds()).some((entry) => entry.startsWith("kittens.mew 1")), "its mew");
    await wait(300);
    await t.assertArt("kitten mewing");
    await t.until("and goes back to its milk", (value) => value.kittens[1].state === "nurse", 2000);
  }

  // The first kitten is full within the idle dim's grace and falls asleep.
  {
    state = await t.until("a full kitten yawns", (value) => value.kittens[0].state === "yawn", 9000);
    await t.assertArt("kitten yawning");
    state = await t.until("and curls up asleep", (value) => value.kittens[0].state === "sleep", 2000);
    await t.until("with a z", (value) => value.floats > 0, 2500);
    await t.assertArt("kitten asleep");
    await t.clearSounds();
    const kitten = state.kittens[0];
    await t.tap(t.at(state, kitten.hit.x, kitten.hit.y));
    await t.until("a tap wakes it", (value) => value.kittens[0].state === "wake", 800);
    assert.ok((await t.sounds()).some((entry) => entry.startsWith("kittens.yawn 0")), "a sleepy squeak");
    state = await t.until("and it drinks again, hungry", (value) => value.kittens[0].state === "nurse" && value.kittens[0].full < 0.2, 2000);
  }

  // Stroking the mother: a purr until the hand stops.
  {
    await t.clearSounds();
    const body = state.rects.body;
    const a = t.at(state, body.x - body.rx * 0.3, body.y - body.ry * 0.4);
    const b = t.at(state, body.x + body.rx * 0.3, body.y - body.ry * 0.4);
    await t.press(1, a);
    for (let i = 0; i < 5; i += 1) {
      await t.glide(1, t.line(a, b, 6), 20);
      await t.glide(1, t.line(b, a, 6), 20);
    }
    state = await t.until("she purrs", (value) => value.mother.purring && value.mother.eyes === "happy", 1000);
    assert.ok((await t.sounds()).includes("kittens.purr true"), "the purr starts");
    await t.assertArt("mother purring");
    await t.lift(1);
    await t.until("the purr stops", (value) => !value.mother.purring, 2500);
    assert.ok((await t.sounds()).includes("kittens.purr false"), "the purr ends");
  }

  // All three asleep: the mother dozes; a tap wakes her with a trill.
  {
    await t.page.evaluate(() => [0, 1, 2].forEach((index) => petBoards.kittens.check("full", index)));
    await t.until("all three sleep", (value) => value.kittens.every((kitten) => kitten.state === "sleep"), 3000);
    state = await t.until("she dozes", (value) => value.mother.asleep && value.mother.eyes === "asleep", 4000);
    await t.assertArt("everyone asleep");
    await t.clearSounds();
    await t.tap(t.at(state, state.rects.head.x, state.rects.head.y));
    state = await t.until("she wakes", (value) => !value.mother.asleep, 800);
    assert.ok((await t.sounds()).includes("kittens.trill"), "a trill");
    // She stays awake only while someone is up: a kitten waking on its own.
    await t.page.evaluate(() => petBoards.kittens.check("wakeIn", 2, 0.2));
    await t.until("a kitten wakes on its own", (value) => value.kittens[2].state === "wake", 1500);
    await t.until("and drinks again", (value) => value.kittens[2].state === "nurse", 2000);
  }

  // The screen dims (or the tab changes) mid-pose, here for the third
  // kitten, the one awake. Dimmed in the same breath as the look, so the
  // one-second pose cannot finish first.
  const dimDuring = (pose) => t.page.evaluate((want) => {
    const now = petBoards.kittens.debug().kittens[2].state;
    if (now === want) showIdleDim();
    return now;
  }, pose);

  // Left mid-yawn: back to a kitten asleep for a whole nap.
  {
    await t.page.evaluate(() => petBoards.kittens.check("full", 2));
    await t.until("a yawn", (value) => value.kittens[2].state === "yawn", 1500);
    assert.equal(await dimDuring("yawn"), "yawn", "dimmed mid-yawn");
    await t.wake();
    await t.page.waitForFunction(() => petBoards.kittens.debug().running);
    state = await t.debug();
    assert.equal(state.kittens[2].state, "sleep", "asleep on return");
    assert.ok(state.kittens[2].sleepFor >= 22, `for a whole nap (${state.kittens[2].sleepFor})`);
    await wait(2000);
    assert.equal((await t.debug()).kittens[2].state, "sleep", "and still asleep");
  }

  // Left mid-wake: back to a hungry kitten that drinks.
  {
    state = await t.debug();
    const kitten = state.kittens[2];
    await t.tap(t.at(state, kitten.hit.x, kitten.hit.y));
    await t.until("waking", (value) => value.kittens[2].state === "wake", 800);
    assert.equal(await dimDuring("wake"), "wake", "dimmed mid-wake");
    await t.wake();
    await t.page.waitForFunction(() => petBoards.kittens.debug().running);
    state = await t.debug();
    assert.equal(state.kittens[2].state, "nurse", "drinking on return");
    assert.ok(state.kittens[2].full < 0.2, `and hungry (${state.kittens[2].full})`);
    await wait(2500);
    assert.equal((await t.debug()).kittens[2].state, "nurse", "not straight back to sleep");
  }

  // The empty floor answers nothing, so touching it is not play.
  {
    await wait(1100);
    const stamp = await t.page.evaluate(() => lastInteractionAt);
    state = await t.debug();
    const mark = state.notes;
    const floor = t.at(state, state.width * 0.5, 30);
    await t.tap(floor);
    await t.press(8, floor);
    await wait(600);
    await t.lift(8);
    state = await t.debug();
    assert.ok(!since(state, mark).includes("lead"), "no lead on the kittens' floor");
    assert.equal(await t.page.evaluate(() => lastInteractionAt), stamp, "an empty floor tap or rest is not play");
  }
  assert.deepEqual(t.errors, []);
  await t.context.close();
  console.log("kittens: mew, full and asleep, wake, purr, dozing mother, trill, waking alone");
}

// Watches every frame for a kitten drawn through the bed or a basket: in
// the bed (under its front rim) nothing may reach below the rim; in a
// basket (between its inside and its front) nothing below the rim's top
// where the front does not cover it; on the floor (over the rim) a kitten
// that is not leaping stands in front of the rim. window.kittenWatch has
// what was seen and what was wrong.
function watchKittens() {
  const board = petBoards.kittens;
  const screen = document.getElementById("kittens-screen");
  const bad = [];
  const seen = { bed: 0, basket: 0, floor: 0, leaping: 0 };
  let stop = false;
  const slack = 2;
  function look() {
    if (stop) return;
    requestAnimationFrame(look);
    const state = board.debug();
    const { geo } = state;
    if (!geo?.bed || !state.running) return;
    const { bed } = geo;
    const front = (x) => {
      const dx = (x - bed.x) / bed.rx;
      return Math.abs(dx) < 1 ? bed.y + bed.ry * Math.sqrt(1 - dx * dx) : bed.y;
    };
    screen.querySelectorAll(".pet-sprite.kitten").forEach((canvas) => {
      if (canvas.hidden || !canvas.width) return;
      const index = Number(canvas.className.match(/kitten-(\d)/)[1]);
      const kitten = state.kittens[index];
      const z = Number(canvas.style.zIndex);
      const place = z < 30 ? "bed" : z < 50 ? "basket" : "floor";
      seen[place] += 1;
      if (kitten.leap && kitten.leap.t > 0 && kitten.leap.t < 1) seen.leaping += 1;
      const what = { index, place, state: kitten.state, leap: kitten.leap && `${kitten.leap.fromPlace} to ${kitten.leap.toPlace} at ${kitten.leap.t.toFixed(2)}` };
      if (place === "floor") {
        const least = front(kitten.x) - geo.kitten * 0.15;
        if (!kitten.leap && kitten.y < least - slack) bad.push({ ...what, feet: Math.round(kitten.y), least: Math.round(least) });
        return;
      }
      const moved = canvas.style.transform.match(/translate3d\(([-\d.]+)px, ([-\d.]+)px/);
      const left = Number(moved[1]);
      const top = Number(moved[2]);
      const density = canvas.width / parseFloat(canvas.style.width);
      const data = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
      const basket = geo.baskets[index];
      let worst = 0;
      let at = null;
      const step = Math.max(1, Math.round(density));
      for (let py = 0; py < canvas.height; py += step) {
        for (let px = 0; px < canvas.width; px += step) {
          if (data[(py * canvas.width + px) * 4 + 3] < 60) continue;
          const x = left + px / density;
          const y = top + py / density;
          let limit;
          if (place === "bed") limit = front(x);
          else {
            const dx = (x - basket.x) / (basket.w * 0.5);
            const rim = basket.y - basket.w * 0.48;
            limit = Math.abs(dx) < 1 ? rim + basket.w * 0.13 * Math.sqrt(1 - dx * dx) : rim;
          }
          if (y - limit > worst) {
            worst = y - limit;
            at = { x: Math.round(x), y: Math.round(y), limit: Math.round(limit) };
          }
        }
      }
      if (worst > slack) bad.push({ ...what, by: Math.round(worst), at });
    });
  }
  window.kittenWatch = { bad, seen, stop() { stop = true; } };
  requestAnimationFrame(look);
}

async function kittenWatchSays(t, label) {
  const { bad, seen } = await t.page.evaluate(() => ({ bad: window.kittenWatch.bad.slice(0, 6), seen: window.kittenWatch.seen }));
  assert.deepEqual(bad, [], `${label}: no kitten drawn through the bed or a basket (${JSON.stringify(seen)})`);
  return seen;
}

// The ball of yarn on the stage, on screen, where a finger takes it.
function yarnAt(t, state) {
  return t.at(state, state.yarn.x, state.yarn.y - state.yarn.z);
}

// Near the end of the ball's loose string on the floor.
function stringEnd(t, state) {
  const r = state.geo.yarn.r;
  return t.at(state, state.yarn.x + r * 2.6, state.yarn.y - state.yarn.z + r * 1.0);
}

async function checkYarn(browser) {
  const t = await openPets(browser, TABLET, "kittens");
  await t.page.evaluate(() => petBoards.kittens.check("care", { needs: { hunger: 0, play: 0.9, fluff: 0 } }));
  await t.page.evaluate(watchKittens);
  let state = await t.debug();
  const K = state.geo.kitten;
  const home = (value) => value.kittens.every((kitten) => kitten.place === "bed" && !kitten.leap) && value.yarn.mode !== "loose" && value.yarn.mode !== "caught";

  // Taken up by the end of its loose string: it dangles from the finger on
  // its thread, and out they come.
  {
    await t.clearSounds();
    const mark = state.notes;
    const ball = stringEnd(t, state);
    assert.ok(Math.hypot(ball.x - yarnAt(t, state).x, ball.y - yarnAt(t, state).y) > state.geo.yarn.r * 2.2, "the string's end, well clear of the ball");
    await t.press(4, ball);
    const above = t.at(state, state.geo.bed.x, state.geo.bed.y + state.geo.bed.ry + K * 0.2);
    await t.glide(4, t.line(ball, above, 16), 20);
    state = await t.until("it dangles", (value) => value.yarn.mode === "held" && value.yarn.thread, 1000);
    assert.ok(since(state, mark).includes("grab yarn"), "taken up by its thread");
    state = await t.until("they leap out", (value) => value.kittens.some((kitten) => kitten.leap?.fromPlace === "bed" && kitten.leap.toPlace === "floor"), 600);
    await t.assertArt("kittens leaping out");
    state = await t.until("all three after it on the floor", (value) => value.kittens.every((kitten) => kitten.state === "chase" && kitten.place === "floor" && !kitten.leap), 2500);
    const log = since(state, mark);
    [0, 1, 2].forEach((index) => assert.ok(log.includes(`kitten ${index} leaps bed to floor`), `kitten ${index} leaps out: ${log}`));
    // It hangs below the finger, no further than its thread.
    const { yarn, geo } = state;
    assert.ok(yarn.y > yarn.fy, `below the finger (${yarn.y} > ${yarn.fy})`);
    assert.ok(Math.hypot(yarn.x - yarn.fx, yarn.y - yarn.fy) <= geo.rope + 1, "on its thread");
    await t.assertArt("dangling");
    // Swung about: they follow it along the floor.
    const left = t.at(state, geo.bed.x - geo.unit * 0.45, geo.bed.y + geo.bed.ry);
    await t.glide(4, t.line(above, left, 12), 30);
    await wait(900);
    state = await t.debug();
    const middle = state.kittens[1];
    assert.ok(Math.abs(middle.x - state.yarn.x) < K * 0.9, `they follow it (${middle.x} by ${state.yarn.x})`);
    // Held low by them: a paw bats it, and it swings away.
    await t.clearSounds();
    const low = t.at(state, state.kittens[1].x, state.kittens[1].y - K * 0.95 - state.geo.rope);
    await t.glide(4, t.line(left, low, 8), 30);
    for (let i = 0; i < 40 && !(await t.sounds()).includes("kittens.bat"); i += 1) {
      await t.shift(4, { x: low.x + Math.sin(i / 3) * 6, y: low.y });
      await wait(60);
    }
    assert.ok((await t.sounds()).includes("kittens.bat"), "a paw bats it");
    state = await t.debug();
    assert.ok(state.kittens.some((kitten) => kitten.bat > 0.1 || kitten.hop > 1), "a kitten up on its hind legs for it");
    await t.assertArt("batting");
  }

  // Let go: it drops and rolls; one pounces, catches it, and they go home.
  {
    await t.clearSounds();
    const mark = (await t.debug()).notes;
    const play = (await t.debug()).care.needs.play;
    await t.lift(4);
    state = await t.until("it drops", (value) => value.yarn.mode === "loose" && !value.yarn.thread, 500);
    state = await t.until("one catches it", (value) => value.yarn.mode === "caught", 9000);
    const catcher = state.yarn.catcher;
    assert.ok(since(state, mark).includes(`kitten ${catcher} catches the yarn`), "a catch");
    const heard = await t.sounds();
    assert.ok(heard.some((entry) => entry.startsWith(`kittens.mew ${catcher}`)), `a mew from the catcher: ${heard}`);
    assert.ok(Math.abs(state.yarn.x - state.kittens[catcher].x) < K * 0.3, "in its paws");
    await wait(500);
    const held = await t.debug();
    assert.ok(Math.abs(held.kittens[catcher].x - state.kittens[catcher].x) < K * 0.2, "and it keeps it, sitting still");
    state = await t.until("back home", home, 6000);
    assert.ok(since(state, mark).some((note) => /kitten \d leaps floor to bed/.test(note)), "they leap back over the rim");
    assert.ok(state.care.needs.play < play, `the play helps (${state.care.needs.play} < ${play})`);
    await t.until("the ball back in its corner", (value) => value.yarn.mode === "rest", 6000);
  }

  // A fling: it flies off across the floor.
  {
    state = await t.debug();
    const ball = yarnAt(t, state);
    await t.press(5, ball);
    const up = { x: ball.x + 40, y: ball.y - 160 };
    await t.glide(5, t.line(ball, up, 8), 20);
    await t.until("dangling again", (value) => value.yarn.mode === "held", 800);
    await wait(500);
    const flick = { x: up.x + 260, y: up.y - 20 };
    await t.glide(5, t.line(up, flick, 4), 12);
    const before = (await t.debug()).yarn.x;
    await t.lift(5);
    state = await t.until("flung", (value) => value.yarn.mode === "loose" && Math.abs(value.yarn.vx) > K * 2, 400);
    state = await t.until("it flies on", (value) => value.yarn.x - before > K * 1.2 || value.yarn.mode === "caught", 1500);
    await t.until("caught and home", (value) => home(value) && value.yarn.mode === "rest", 16000);
  }

  // A tap rolls it out for a chase.
  {
    state = await t.debug();
    await t.tap(yarnAt(t, state));
    state = await t.until("it rolls out", (value) => value.yarn.mode === "loose" && value.kittens.every((kitten) => kitten.state === "chase"), 600);
    await t.until("a catch after a tap", (value) => value.yarn.mode === "caught", 9000);
    await t.until("home after a tap", (value) => home(value) && value.yarn.mode === "rest", 9000);
  }

  // Peekaboo leaves the ball be.
  {
    await t.tapButton('#kittens-screen [data-pet-action="game"]');
    state = await t.until("into the baskets", (value) => value.game && value.kittens.every((kitten) => kitten.place === "basket" && !kitten.leap), 3000);
    const ball = yarnAt(t, state);
    await t.press(6, ball);
    await t.glide(6, t.line(ball, { x: ball.x + 30, y: ball.y - 120 }, 6), 20);
    await t.lift(6);
    state = await t.debug();
    assert.equal(state.yarn.mode, "rest", "no dangling in a game");
    assert.ok(state.kittens.every((kitten) => kitten.state === "peek"), "still in their baskets");
    await t.page.evaluate(() => { showIdleDim(); });
    await t.wake();
    await t.page.waitForFunction(() => petBoards.kittens.debug().running);
    await t.until("game over and home", (value) => !value.game && home(value), 3000);
  }

  // Left mid-dangle: back to the ball in its corner and the kittens drinking.
  {
    state = await t.debug();
    const ball = yarnAt(t, state);
    await t.press(7, ball);
    await t.glide(7, t.line(ball, { x: ball.x + 60, y: ball.y - 200 }, 10), 20);
    await t.until("out after it", (value) => value.yarn.mode === "held" && value.kittens.some((kitten) => kitten.leap), 1000);
    await t.page.evaluate(() => { showIdleDim(); });
    await t.lift(7);
    await t.wake();
    await t.page.waitForFunction(() => petBoards.kittens.debug().running);
    state = await t.debug();
    assert.equal(state.yarn.mode, "rest", "the ball is back in its corner");
    assert.equal(state.yarn.thread, false, "no thread");
    assert.deepEqual(state.kittens.map((kitten) => [kitten.state, kitten.leap]), [["nurse", null], ["nurse", null], ["nurse", null]], "all three drinking, none mid-leap");
  }
  await kittenWatchSays(t, "yarn");
  assert.deepEqual(t.errors, []);
  await t.context.close();
  console.log("yarn: dangle, leap out, follow, bat, drop, catch, home, fling, tap, not in a game, leaving");
}

// Every frame of every kind of leap, on the tablet and a phone (with grown
// kittens, the biggest).
async function checkLeaps(browser) {
  for (const [viewport, grown] of [[TABLET, false], [PHONE, true]]) {
    const t = await openPets(browser, viewport, "kittens");
    const label = `${viewport.label}${grown ? ", grown" : ""}`;
    await t.page.evaluate((big) => petBoards.kittens.check("care", { needs: { hunger: 0, play: 0.9, fluff: 0 }, ...(big ? { goodMs: 400 * 24 * 3600 * 1000 } : {}) }), grown);
    await wait(300);
    await t.page.evaluate(watchKittens);
    const home = (value) => value.kittens.every((kitten) => kitten.place === "bed" && !kitten.leap) && value.yarn.mode !== "loose" && value.yarn.mode !== "caught";
    // Yarn: out to play in front of the bed, and back.
    await t.tapButton('#kittens-screen [data-pet-action="yarn"]');
    await t.until(`${label}: out to play`, (value) => value.kittens.every((kitten) => kitten.state === "play" && !kitten.leap), 3000);
    await t.until(`${label}: home from play`, (value) => value.yarn.mode !== "play" && value.yarn.mode !== "in" && home(value), 14000);
    // Peekaboo: into the baskets, one found, then out and home.
    await t.tapButton('#kittens-screen [data-pet-action="game"]');
    let state = await t.until(`${label}: one up`, (value) => value.game?.up && value.kittens[value.game.up.index].pop > 0.9, 4000);
    const hit = state.kittens[state.game.up.index].hit;
    await t.tap(t.at(state, hit.x, hit.y));
    await t.until(`${label}: game over`, (value) => !value.game, 20000);
    await t.until(`${label}: home from the baskets`, home, 4000);
    // A dangle over the bed and down in front, then a catch and home.
    state = await t.debug();
    const { bed, unit } = state.geo;
    const ball = yarnAt(t, state);
    await t.press(3, ball);
    const over = t.at(state, bed.x + unit * 0.2, bed.y);
    const front = t.at(state, bed.x - unit * 0.2, bed.y + bed.ry + state.geo.kitten * 0.3);
    await t.glide(3, t.line(ball, over, 30), 30);
    await t.glide(3, t.line(over, front, 30), 30);
    await t.lift(3);
    await t.until(`${label}: home after the dangle`, (value) => home(value) && value.yarn.mode === "rest", 18000);
    // Leaving the baskets for the floor: a game over, and the ball taken
    // up as they leap home.
    await t.tapButton('#kittens-screen [data-pet-action="game"]');
    await t.until(`${label}: in the baskets`, (value) => value.kittens.every((kitten) => kitten.place === "basket" && !kitten.leap), 3000);
    await t.until(`${label}: missed`, (value) => !value.game, 20000);
    state = await t.debug();
    const again = yarnAt(t, state);
    await t.press(2, again);
    await t.glide(2, t.line(again, { x: again.x + 80, y: again.y - 140 }, 10), 25);
    await t.until(`${label}: out of the baskets after it`, (value) => value.kittens.every((kitten) => kitten.state === "chase" && !kitten.leap), 3000);
    await t.lift(2);
    await t.until(`${label}: home at last`, (value) => home(value) && value.yarn.mode === "rest", 16000);
    const seen = await kittenWatchSays(t, label);
    assert.ok(seen.bed > 0 && seen.basket > 0 && seen.floor > 0 && seen.leaping > 100, `${label}: watched every place and many leaping frames: ${JSON.stringify(seen)}`);
    assert.deepEqual(t.errors, []);
    await t.context.close();
  }
  console.log("leaps: nothing drawn through the bed or a basket, tablet and grown on a phone");
}

// The puppy getting dirty, and the hose that washes it and that it plays in.
const HOSE = '#puppy-screen [data-pet-action="hose"]';

async function checkHoseFit(browser) {
  // Feed, Hose and Bath all fit every screen, and the water reaches every
  // part of the stage with nothing cut off.
  for (const viewport of VIEWPORTS) {
    const t = await openPets(browser, viewport, "puppy");
    const label = viewport.label;
    const { width: W, height: H } = viewport;
    await t.page.evaluate(() => petBoards.puppy.check("care", { needs: { mud: 0.9, hunger: 0 } }));
    let state = await t.until(`${label}: Bath comes`, (value) => value.shownButtons.includes("bath"), 2000);
    await wait(600);
    const buttons = await t.page.evaluate(() => {
      const box = (element) => {
        const rect = element.getBoundingClientRect();
        return { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height };
      };
      const header = document.querySelector(".topbar").getBoundingClientRect().bottom;
      return [...document.querySelectorAll("#puppy-screen .pet-button:not([hidden])")].map((button) => ({
        action: button.dataset.petAction, box: box(button), word: box(button.querySelector("span")), picture: box(button.querySelector("img")), header,
      }));
    });
    assert.deepEqual(buttons.map((button) => button.action), ["feed", "hose", "bath"], `${label}: Feed, Hose and Bath`);
    const within = (inner, outer) => inner.left >= outer.left - 1 && inner.right <= outer.right + 1 && inner.top >= outer.top - 1 && inner.bottom <= outer.bottom + 1;
    buttons.forEach(({ action, box, word, picture, header }) => {
      assert.ok(box.left >= BAND - 1 && box.right <= W - BAND + 1 && box.bottom <= H - BAND + 1 && box.top >= header, `${label}: ${action} is clear of the band ${JSON.stringify(box)}`);
      assert.ok(box.height >= 48 && box.width >= 64, `${label}: ${action} is big enough to touch ${JSON.stringify(box)}`);
      assert.ok(within(word, box) && within(picture, box), `${label}: ${action}'s picture and word are inside it ${JSON.stringify({ box, word, picture })}`);
    });
    buttons.forEach((one, index) => buttons.slice(index + 1).forEach((other) => {
      const apart = one.box.right <= other.box.left + 1 || other.box.right <= one.box.left + 1 || one.box.bottom <= other.box.top + 1 || other.box.bottom <= one.box.top + 1;
      assert.ok(apart, `${label}: ${one.action} and ${other.action} do not overlap`);
    }));
    await t.tapButton(HOSE);
    state = await t.until(`${label}: the hose comes out`, (value) => value.hose.show === 1, 2000);
    await t.assertArt(`${label} hose out`);
    // The corners (the game's button has the top right one) and the middle.
    for (const [fx, fy] of [[0.02, 0.02], [0.02, 0.98], [0.98, 0.98], [0.98, 0.55], [0.5, 0.5]]) {
      const point = t.at(state, state.width * fx, state.height * fy);
      await t.press(1, point);
      await t.until(`${label}: the water lands at ${fx}, ${fy}`, (value) => value.hose.spraying && value.hose.head === 1 && value.hose.aim
        && Math.hypot(value.hose.land.x - value.hose.aim.x, value.hose.land.y - value.hose.aim.y) < 2, 2000);
      await wait(120);
      await t.assertArt(`${label} the hose at ${fx}, ${fy}`);
      const top = await t.page.evaluate(() => {
        const board = petBoards.puppy.debug();
        return board.hose.tip.y;
      });
      assert.ok(top > 0, `${label}: the nozzle's tip is on the stage (${top})`);
      await t.lift(1);
    }
    assert.deepEqual(t.errors, []);
    await t.context.close();
  }
  console.log("hose-fit: Feed, Hose and Bath fit every screen; the water reaches every part of the stage, nothing cut off");
}

async function checkHose(browser) {
  const t = await openPets(browser, TABLET, "puppy");
  let state = await t.until("the puppy settles", (value) => value.state === "idle" && value.puppy.hop === 0, 3000);
  const L = state.geo.unit;
  const mid = (state.geo.top + state.geo.bottom) / 2;
  const near = (a, b, within = 3) => a && Math.hypot(a.x - b.x, a.y - b.y) <= within;
  const onStage = (point) => ({ x: point.x - state.origin.left, y: point.y - state.origin.top });

  // Dirt is drawn a little more at every level, from the paws first to the
  // face last; soaked, the coat looks it.
  const dirt = await t.page.evaluate(() => petBoards.puppy.check("dirt"));
  const levels = dirt.levels;
  const total = levels[levels.length - 1].diff;
  levels.slice(1).forEach((level, index) => {
    const before = levels[index];
    assert.ok(level.diff > before.diff, `dirtier to see at ${level.mud} than at ${before.mud} (${before.diff} to ${level.diff})`);
    assert.ok(level.diff - before.diff <= total * 0.3, `no sudden jump in dirt from ${before.mud} to ${level.mud} (${level.diff - before.diff} of ${total})`);
  });
  const level = (mud) => levels.find((one) => one.mud === mud);
  assert.ok(level(0.1).legs > 0 && level(0.1).coat > 0, `a little dirt shows at once, on its paws and coat ${JSON.stringify(level(0.1))}`);
  assert.equal(level(0.4).head, 0, "its face stays clean until it is quite dirty");
  assert.ok(level(1).head > 0, "and gets muddy at the last");
  assert.ok(level(1).legs > level(0.3).legs * 1.2, `its legs get muddier too ${JSON.stringify([level(0.3), level(1)])}`);
  assert.ok(dirt.wet.coat > 0, `a soaked coat looks it ${JSON.stringify(dirt.wet)}`);

  // Running about makes it muddier; sitting still does not.
  await t.page.evaluate(() => petBoards.puppy.check("care", { needs: { mud: 0, hunger: 0, play: 0 } }));
  const sitting = (await t.debug()).care.needs.mud;
  await wait(1500);
  const sat = (await t.debug()).care.needs.mud;
  assert.ok(sat - sitting < 0.001, `sitting still keeps it about as clean (${sitting} to ${sat})`);
  for (let run = 0; run < 4; run += 1) {
    state = await t.debug();
    const side = state.puppy.x < state.width / 2 ? state.geo.right : state.geo.left;
    await t.tap(t.at(state, side, lerp(state.geo.top, state.geo.bottom, run % 2 ? 0.7 : 0.3)));
    await t.until(`it runs across the yard (${run})`, (value) => value.state === "idle" && value.puppy.hop === 0, 5000);
  }
  const ran = (await t.debug()).care.needs.mud;
  assert.ok(ran - sat > 0.006, `running about muddies it (${sat} to ${ran})`);

  // Hose: the nozzle comes up and the button stays pressed in.
  await t.clearSounds();
  await t.tapButton(HOSE);
  state = await t.until("the hose comes out", (value) => value.hose.on && value.hose.show === 1, 2000);
  assert.equal(state.hose.pressed, true, "Hose is pressed in");
  assert.ok((await t.sounds()).includes("puppy.valve true"), "the tap squeaks on");
  assert.equal(state.hose.spraying, false, "no water until a finger says where");

  // A finger on the grass: water at once, there.
  const grass = t.at(state, state.puppy.x < state.width / 2 ? state.geo.right - 20 : state.geo.left + 20, lerp(state.geo.top, state.geo.bottom, 0.35));
  await t.press(1, grass);
  await wait(110);
  state = await t.debug();
  assert.equal(state.hose.spraying, true, "the water comes the moment a finger lands, not after a rest");
  state = await t.until("the water lands under the finger", (value) => value.hose.head === 1 && near(value.hose.land, onStage(grass)), 1000);
  // The puppy comes to play in it: back and forth through the water.
  state = await t.until("the puppy comes to play in the water", (value) => value.state === "frolic", 2000);
  state = await t.until("it leaps through the water, back and forth", (value) => value.puppy.frolic?.leaps >= 2, 7000);
  assert.ok(Math.abs(state.puppy.x - state.hose.land.x) < L * 1.1, `it plays where the water lands ${JSON.stringify({ puppy: state.puppy.x, land: state.hose.land })}`);
  assert.ok(state.puddles.some((one) => Math.abs(one.x - state.hose.land.x) < L * 0.6), `a puddle forms there ${JSON.stringify(state.puddles)}`);
  let heard = await t.sounds();
  assert.ok(heard.includes("puppy.spray"), "the hose hisses");
  assert.ok(heard.includes("puppy.splash"), "it lands from a leap with a splash");
  assert.ok(state.puppy.wet > 0.5, `it gets wet (${state.puppy.wet})`);

  // The finger moves: the water follows it, and the puppy the water.
  const other = t.at(state, state.puppy.x < state.width / 2 ? state.geo.right - 20 : state.geo.left + 20, lerp(state.geo.top, state.geo.bottom, 0.75));
  await t.glide(1, t.line(grass, other, 8), 30);
  state = await t.until("the water follows the finger", (value) => near(value.hose.land, onStage(other), 4), 1500);
  state = await t.until("and the puppy follows the water", (value) => value.state === "frolic" && Math.abs(value.puppy.x - value.hose.land.x) < L * 0.8, 5000);

  // Water on a muddy puppy washes it clean, with muddy drips.
  await t.page.evaluate(() => petBoards.puppy.check("care", { needs: { mud: 0.9 } }));
  const washMark = (await t.debug()).notes;
  let finger = other;
  let drips = 0;
  let hitIt = false;
  const washStart = Date.now();
  for (;;) {
    state = await t.debug();
    if (since(state, washMark).includes("puppy clean")) break;
    assert.ok(Date.now() - washStart < 6000, `the hose washes it within a few seconds ${JSON.stringify({ mud: state.care.needs.mud, hitting: state.hose.hitting, state: state.state })}`);
    hitIt ||= state.hose.hitting === "puppy";
    drips = Math.max(drips, await t.page.evaluate(() => document.querySelectorAll("#puppy-screen .pet-drop.muddy").length));
    const r = state.rects.puppy;
    const onIt = t.at(state, r.x, r.y);
    await t.glide(1, t.line(finger, onIt, 2), 20);
    finger = onIt;
    await wait(120);
  }
  assert.ok(hitIt, "the water landed on it");
  assert.ok(drips > 0, "muddy water drips off it");
  assert.ok(state.puppy.wet > 0.8, `soaked (${state.puppy.wet})`);
  assert.ok(state.care.needs.mud < 0.01, `it is clean (${state.care.needs.mud})`);
  heard = await t.sounds();
  assert.ok(heard.includes("puppy.splash"), "a splash on it");

  // Lifted: the water stops, and the puppy shakes itself off.
  await t.lift(1);
  state = await t.until("the water stops when the finger lifts", (value) => !value.hose.spraying, 400);
  state = await t.until("the puppy shakes itself", (value) => value.state === "shake", 2500);
  state = await t.until("then it is damp, not soaked", (value) => value.state === "idle", 3000);
  assert.ok(state.puppy.wet <= 0.26, `damp after a shake (${state.puppy.wet})`);
  await wait(400);
  state = await t.until("the stream has fallen away", (value) => value.hose.head === 0, 1000);
  assert.ok(!(await t.page.locator("#puppy-screen .pet-sprite.water").isVisible()), "no stream without water");

  // A tap is a short squirt.
  let sprays = state.hose.sprays;
  await t.press(1, grass);
  await wait(40);
  await t.lift(1);
  await wait(120);
  state = await t.debug();
  assert.equal(state.hose.sprays, sprays + 1, "a tap squirts");
  assert.equal(state.hose.spraying, true, "a squirt, not a blink");
  state = await t.until("the squirt stops by itself", (value) => !value.hose.spraying, 800);

  // Two fingers: the newest aims it; lifted, the other takes over.
  const left = t.at(state, state.geo.left, mid);
  const right = t.at(state, state.geo.right, mid);
  await t.press(1, left);
  await wait(150);
  await t.press(2, right);
  state = await t.until("the newest finger aims it", (value) => near(value.hose.aim, onStage(right)), 600);
  await t.lift(2);
  state = await t.until("lifted, the other finger aims it again", (value) => near(value.hose.aim, onStage(left)) && value.hose.spraying, 600);
  await t.lift(1);
  state = await t.until("both lifted, it stops", (value) => !value.hose.spraying, 600);

  // A palm sprays nothing.
  sprays = state.hose.sprays;
  await t.press(6, grass, { radiusX: 50, radiusY: 50 });
  await wait(300);
  await t.lift(6);
  await wait(100);
  assert.equal((await t.debug()).hose.sprays, sprays, "a palm sprays nothing");

  // Out but unused, nothing is drawn again; spraying, the stream flows
  // about twenty times a second at most.
  await wait(1500);
  let first = await t.debug();
  await wait(1500);
  let second = await t.debug();
  assert.equal(second.redraws.water - first.redraws.water, 0, "no stream drawn while the hose waits");
  assert.ok(second.redraws.hose - first.redraws.hose <= 1, `the nozzle stays drawn while it waits (${second.redraws.hose - first.redraws.hose})`);
  await t.press(1, grass);
  await wait(500);
  first = await t.debug();
  await wait(2000);
  second = await t.debug();
  const flows = (second.redraws.water - first.redraws.water) / ((second.clock - first.clock) || 1);
  assert.ok(flows >= 8 && flows <= BUSY_DRAWS_PER_S, `the stream flows, drawn about twenty times a second at most (${flows.toFixed(1)})`);
  await t.lift(1);
  await t.until("stops", (value) => !value.hose.spraying, 600);

  // Left alone a while, it is put away.
  await wait(5500);
  assert.equal((await t.debug()).hose.on, true, "not put away too soon");
  await t.clearSounds();
  state = await t.until("unused a while, the hose is put away", (value) => !value.hose.on, 5000);
  assert.ok(state.hose.idle >= 7.5, `after about eight seconds (${state.hose.idle.toFixed(1)})`);
  assert.equal(state.hose.pressed, false, "Hose pops back out");
  assert.ok((await t.sounds()).includes("puppy.valve false"), "the tap squeaks off");
  state = await t.until("the nozzle goes down", (value) => value.hose.show === 0, 1500);
  assert.ok(!(await t.page.locator("#puppy-screen .pet-sprite.hose").isVisible()), "the nozzle is gone");
  // Fingers are fingers again: a tap on the puppy is a tap on it.
  state = await t.until("the puppy is free", (value) => value.state === "idle", 3000);
  const markTap = state.notes;
  await t.tap(t.at(state, state.rects.puppy.x, state.rects.puppy.y));
  state = await t.debug();
  assert.ok(since(state, markTap).includes("tap puppy"), "a tap on the puppy is a tap again");

  // Hose again puts it away; Feed, Bath and Bones put it away too.
  await t.tapButton(HOSE);
  await t.until("out", (value) => value.hose.on, 1000);
  await t.tapButton(HOSE);
  state = await t.until("Hose again puts it away", (value) => !value.hose.on && !value.hose.pressed, 1000);
  await t.tapButton(HOSE);
  await t.until("out", (value) => value.hose.on, 1000);
  await t.tapButton('#puppy-screen [data-pet-action="feed"]');
  state = await t.until("Feed puts it away and the puppy goes to eat", (value) => !value.hose.on && ["toBowl", "eat"].includes(value.state), 1500);
  await t.until("it eats up", (value) => value.state === "idle" && value.bowl.kibble === 0, 10000);
  await t.page.evaluate(() => petBoards.puppy.check("care", { needs: { mud: 0.9 } }));
  await t.until("Bath comes", (value) => value.shownButtons.includes("bath"), 2000);
  await t.tapButton(HOSE);
  await t.until("out", (value) => value.hose.on, 1000);
  await t.tapButton('#puppy-screen [data-pet-action="bath"]');
  state = await t.until("Bath puts it away and brings the tub", (value) => !value.hose.on && value.tub.shown, 1500);
  await t.tapButton(HOSE);
  state = await t.until("the hose takes over from the tub", (value) => value.hose.on && !value.tub.shown, 1500);
  await t.until("the puppy is out of the tub", (value) => !["toTub", "bath"].includes(value.state), 1500);
  await t.tapButton('#puppy-screen [data-pet-action="game"]');
  state = await t.until("Bones puts it away", (value) => !value.hose.on && value.game, 1500);
  assert.ok(!(await t.page.locator(HOSE).isVisible()), "Hose steps aside for the game");
  await t.open("turtle");
  await t.open("puppy");

  // Dimmed mid-spray: the hose is put away at once, the puddles go.
  state = await t.debug();
  await t.tapButton(HOSE);
  await t.until("out", (value) => value.hose.on, 1000);
  await t.press(1, grass);
  await t.until("spraying", (value) => value.hose.spraying && value.puddles.length > 0, 1500);
  await t.page.evaluate(() => showIdleDim());
  await wait(200);
  await t.lift(1);
  await t.wake();
  await t.page.waitForFunction(() => petBoards.puppy.debug().running);
  state = await t.debug();
  assert.ok(!state.hose.on && !state.hose.spraying && state.hose.show === 0 && state.hose.head === 0, `dimmed, the hose was put away ${JSON.stringify(state.hose)}`);
  assert.deepEqual(state.puddles, [], "and the puddles dried");
  assert.notEqual(state.state, "frolic");
  assert.equal(await t.page.locator(HOSE).getAttribute("aria-pressed"), "false");
  assert.deepEqual(t.errors, []);
  await t.context.close();
  console.log("hose: dirt drawn a little at a time and from running; the hose sprays where a finger is, at once; the puppy leaps through the water and is washed clean, then shakes; squirts, two fingers, palms, paint, put away by itself and by the other buttons and dimming");
}

async function checkWinter(browser) {
  const asked = [];
  const t = await openPets(browser, TABLET, "puppy", (context) => { context.on("request", (request) => asked.push(request.url())); });
  // The painters: snow is drawn, and nothing of Christmas.
  const inked = await t.page.evaluate(() => {
    const drawn = (paint) => {
      const c = Object.assign(document.createElement("canvas"), { width: 200, height: 200 }).getContext("2d");
      paint(c);
      return c.getImageData(0, 0, 200, 200).data.some(Boolean);
    };
    return {
      snow: [(c) => Festive.snowman(c, 100, 180, 150), (c) => Festive.cap(c, [[20, 100], [180, 100]], 14), (c) => Festive.drifts(c, 200, 20, 200)].map(drawn),
      christmas: [
        (c) => Festive.tree(c, 100, 180, 150), (c) => Festive.lights(c, 10, 50, 190, 50, 10, 30, 7), (c) => Festive.wreath(c, 100, 100, 50),
        (c) => Festive.bow(c, 100, 100, 40, 2), (c) => Festive.candyCane(c, 100, 180, 100), (c) => Festive.hat(c, 100, 100, 80),
      ].map(drawn),
    };
  });
  assert.deepEqual(inked, { snow: [true, true, true], christmas: [false, false, false, false, false, false] });
  for (const name of ["fish", "puppy", "turtle", "kittens", "horse", "barn"]) {
    if (await t.page.evaluate(() => document.body.dataset.page) !== name) await t.page.locator(`[data-page-target="${name}"]`).tap();
    await t.page.waitForFunction((name) => (name === "fish" ? fishTank : petBoards[name]).active !== false && document.body.dataset.page === name, name);
    const look = () => t.page.evaluate((name) => {
      const screen = document.getElementById(`${name}-screen`);
      const { festive } = name === "fish" ? fishTank : petBoards[name];
      festive.visit();
      const sheets = [...screen.querySelectorAll(".festive-snow > i")];
      return {
        falling: sheets.map((one) => one.getAnimations().every((animation) => animation.playState === "running")),
        at: sheets.map((one) => new DOMMatrix(getComputedStyle(one).transform).f),
        area: screen.querySelector(".festive-snow").getBoundingClientRect().toJSON(),
        christmas: screen.querySelectorAll(".santa, .tree-lights, .gift, .stocking, .toy").length,
        flying: festive.debug().flying, gifts: festive.debug().gifts.length,
      };
    }, name);
    const before = await look();
    await wait(300);
    const after = await look();
    assert.deepEqual(before.falling, [true, true], `${name}: it snows`);
    assert.ok(after.at.every((y, k) => y !== before.at[k]), `${name}: the flakes fall`);
    assert.ok(before.area.width > 60 && before.area.height > 60, `${name}: somewhere to see it`);
    assert.deepEqual([after.christmas, after.flying, after.gifts], [0, false, 0], `${name}: nothing of Christmas`);
  }
  await t.page.waitForFunction(() => PET_CLIPS.every((name) => petClipBuffers.get(name)), null, { timeout: 8000 });
  assert.deepEqual(asked.filter((url) => /santa|jingle/.test(url)), [], "Santa and his bells are not loaded");
  assert.deepEqual(t.errors, []);
  await t.context.close();
  console.log("winter: snow in all six tabs, and nothing of Christmas");
}

async function checkFestive(browser) {
  const TABS = ["fish", ...PETS, "barn"];
  const go = async (t, name) => {
    if (await t.page.locator('[data-group-target="pets"]').getAttribute("aria-pressed") !== "true") await t.page.locator('[data-group-target="pets"]').tap();
    if (await t.page.evaluate(() => document.body.dataset.page) !== name) await t.page.locator(`[data-page-target="${name}"]`).tap();
    await t.page.waitForFunction((name) => (name === "fish" ? fishTank : petBoards[name]).active !== false && document.body.dataset.page === name, name);
  };
  const onTab = (t, name, what, ...args) => t.page.evaluate(([name, what, args]) => (name === "fish" ? fishTank : petBoards[name]).festive[what](...args), [name, what, args]);
  // The snow and lights of a tab: what moves, and where a flake sheet is.
  const look = (t, name) => t.page.evaluate((name) => {
    const screen = document.getElementById(`${name}-screen`);
    const sheets = [...screen.querySelectorAll(".festive-snow > i")];
    const moving = (elements) => elements.map((one) => one.getAnimations().map((animation) => animation.playState));
    return {
      snow: moving(sheets), lights: moving([...screen.querySelectorAll(".tree-lights > canvas")]),
      at: sheets.map((one) => new DOMMatrix(getComputedStyle(one).transform).f),
      area: screen.querySelector(".festive-snow").getBoundingClientRect().toJSON(),
      santa: !screen.querySelector(".santa").hidden,
      scroll: [document.scrollingElement.scrollHeight - innerHeight, document.scrollingElement.scrollWidth - innerWidth],
    };
  }, name);

  const inTurn = async () => {
    const t = await openAtChristmas(browser, TABLET, "puppy");
    const started = Date.now();
    // Santa by himself, about eight seconds after the tab opened.
    await t.page.waitForFunction(() => petBoards.puppy.festive.debug().flying, null, { timeout: 11000 });
    assert.ok(Date.now() - started > 5000, "not at once");
    let state = await onTab(t, "puppy", "debug");
    assert.deepEqual([state.flights, state.ringing], [1, true], "with his bells");
    const says = await t.page.locator("#puppy-screen .santa-says").evaluate((one) => [...one.children].map((words) => words.textContent).join(" "));
    assert.equal(says, "Ho-ho-ho, Merry Christmas!");
    await t.page.waitForFunction(() => !petBoards.puppy.festive.debug().flying, null, { timeout: 11000 });
    assert.equal((await look(t, "puppy")).santa, false, "and he is gone");
    assert.equal((await onTab(t, "puppy", "debug")).ringing, false);

    for (const name of TABS) {
      await go(t, name);
      const before = await look(t, name);
      await wait(300);
      const after = await look(t, name);
      assert.ok(before.snow.length === 2 && before.snow.flat().every((one) => one === "running"), `${name}: it snows ${JSON.stringify(before.snow)}`);
      assert.ok(after.at.every((y, k) => y !== before.at[k]), `${name}: the flakes fall`);
      assert.ok(before.area.width > 60 && before.area.height > 60, `${name}: somewhere to see it ${JSON.stringify(before.area)}`);
      assert.ok(before.lights.length >= 2 && before.lights.flat().every((one) => one === "running"), `${name}: a tree with its lights on`);
      assert.ok(before.scroll.every((over) => over <= 0), `${name}: nothing scrolls`);
      // Left with Santa on his way, everything stops.
      await onTab(t, name, "visit");
      assert.equal((await onTab(t, name, "debug")).flying, true);
      await go(t, name === "turtle" ? "puppy" : "turtle");
      state = await onTab(t, name, "debug");
      assert.deepEqual([state.flying, state.ringing], [false, false], `${name}: Santa and his bells stop`);
      const left = await look(t, name);
      assert.ok([...left.snow, ...left.lights].flat().every((one) => one !== "running"), `${name}: nothing falls or twinkles once left`);
    }
    assert.deepEqual(t.errors, []);
    await t.context.close();
  };

  const games = async () => {
    const t = await openAtChristmas(browser, TABLET, "turtle");
    // A touch goes through him to what is under him.
    await onTab(t, "turtle", "visit");
    const under = await t.page.evaluate(() => {
      const santa = document.querySelector("#turtle-screen .santa");
      santa.getAnimations()[0].currentTime = 4200;
      const { left, top, width, height } = santa.getBoundingClientRect();
      return Boolean(document.elementFromPoint(left + width / 2, top + height / 2).closest(".santa"));
    });
    assert.equal(under, false, "touches go through Santa");
    // A game sends him off, and he does not come while it is on.
    await t.page.evaluate(() => petBoards.turtle.action("game"));
    let state = await onTab(t, "turtle", "debug");
    assert.deepEqual([state.flying, state.ringing], [false, false], "a game sends him off");
    await go(t, "barn");
    await onTab(t, "barn", "visit");
    await t.page.evaluate(() => petBoards.barn.action("song"));
    state = await onTab(t, "barn", "debug");
    assert.deepEqual([state.flying, state.ringing], [false, false], "so does the song");
    assert.equal((await look(t, "barn")).snow.flat().every((one) => one === "running"), true, "it snows on the concert");
    await go(t, "horse");
    await t.page.evaluate(() => petBoards.horse.action("game"));
    const riding = await look(t, "horse");
    const stage = await t.page.locator("#horse-screen .pet-stage").evaluate((one) => one.clientWidth);
    assert.ok(Math.abs(riding.area.width - stage) < 2, "a ride goes through the snow");
    assert.deepEqual(t.errors, []);
    await t.context.close();
  };

  // His first visit falls due in the middle of Bones: he comes after it.
  const waits = async () => {
    const t = await openAtChristmas(browser, TABLET, "puppy");
    await wait(4000);
    await t.page.evaluate(() => petBoards.puppy.action("game"));
    await t.page.waitForFunction(() => {
      const { flights } = petBoards.puppy.festive.debug();
      const playing = document.getElementById("puppy-screen").classList.contains("pet-game-on");
      window.interrupted ||= playing && flights > 0;
      return flights > 0;
    }, null, { timeout: 25000, polling: 100 });
    assert.equal(await t.page.evaluate(() => window.interrupted), false, "Santa waits for the game");
    await t.context.close();
  };

  const still = async () => {
    const t = await openAtChristmas(browser, TABLET, "puppy");
    await t.page.emulateMedia({ reducedMotion: "reduce" });
    const seen = await look(t, "puppy");
    assert.deepEqual([...seen.snow, ...seen.lights].flat(), [], "nothing falls or twinkles with reduced motion");
    await onTab(t, "puppy", "visit");
    const places = await t.page.evaluate(() => {
      const santa = document.querySelector("#puppy-screen .santa");
      return [1500, 4000, 7000].map((time) => {
        santa.getAnimations()[0].currentTime = time;
        return santa.getBoundingClientRect().left;
      });
    });
    assert.ok(places.every((x) => Math.abs(x - places[0]) < 1), `he stays in one place ${places}`);
    await t.context.close();
  };

  // On every screen each tree is big enough to see and all on the stage, and
  // his greeting is whole while he crosses the middle.
  const fits = async (viewport) => {
    const t = await openAtChristmas(browser, viewport, "puppy");
    for (const name of TABS) {
      await go(t, name);
      // (The lights' box is a little wider than the tree and its presents.)
      const trees = await t.page.evaluate((name) => {
        const screen = document.getElementById(`${name}-screen`);
        const stage = (screen.querySelector(".pet-stage") || document.getElementById("fish-tank")).getBoundingClientRect();
        return [...screen.querySelectorAll(".tree-lights")].map((one) => {
          const { left, right, top, bottom } = one.querySelector("canvas").getBoundingClientRect();
          return { left: left - stage.left, right: stage.right - right, top: top - stage.top, bottom: stage.bottom - bottom, tall: bottom - top };
        });
      }, name);
      assert.ok(trees.length && trees.every((tree) => tree.tall >= 30 && Math.min(tree.left, tree.right) > -0.06 * tree.tall && Math.min(tree.top, tree.bottom) > -4), `${viewport.label} ${name}: its tree shows ${JSON.stringify(trees)}`);
      for (let turn = 0; turn < 2; turn += 1) {
        await onTab(t, name, "visit");
        const bad = await t.page.evaluate((name) => {
          const screen = document.getElementById(`${name}-screen`);
          const stage = (screen.querySelector(".pet-stage") || document.getElementById("fish-tank")).getBoundingClientRect();
          const santa = screen.querySelector(".santa");
          const flight = santa.getAnimations()[0];
          flight.pause();
          return [2300, 4200, 6500].flatMap((time) => {
            flight.currentTime = time;
            const { left, top, right, bottom } = santa.querySelector(".santa-says").getBoundingClientRect();
            const inside = left >= stage.left && right <= stage.right && top >= stage.top && bottom <= stage.bottom;
            return inside ? [] : [{ time, left, top, right, bottom, stage: stage.toJSON() }];
          });
        }, name);
        assert.deepEqual(bad, [], `${viewport.label} ${name}: the greeting shows in full`);
      }
    }
    assert.deepEqual(t.errors, []);
    await t.context.close();
  };
  await Promise.all([inTurn(), games(), waits(), still()]);
  await Promise.all(VIEWPORTS.map(fits));
}

async function checkGifts(browser) {
  const SCENES = ["fish", ...PETS, "barn", "indoors"];
  const page = (scene) => (scene === "indoors" ? "barn" : scene);
  const look = (t, scene) => t.page.evaluate((name) => {
    const root = name === "fish" ? document.getElementById("fish-tank") : document.querySelector(`#${name}-screen .pet-stage`);
    const rect = root.getBoundingClientRect();
    return {
      stage: { left: rect.left + root.clientLeft, top: rect.top + root.clientTop, width: root.clientWidth, height: root.clientHeight },
      gifts: (name === "fish" ? fishTank : petBoards[name]).festive.debug().gifts,
      toys: [...root.querySelectorAll(".toy:not([hidden])")].map((toy) => ({ ...toy.getBoundingClientRect().toJSON(), drawn: toy.naturalWidth > 0, up: Boolean(toy.closest(".festive-front")) })),
      wrapped: root.querySelectorAll(".gift:not([hidden])").length,
      scraps: root.querySelectorAll(".scrap").length,
    };
  }, page(scene));
  const age = (t, scene, seconds) => t.page.evaluate(([name, seconds]) => (name === "fish" ? fishTank : petBoards[name]).festive.age(seconds), [page(scene), seconds]);
  const go = async (t, scene) => {
    if (await t.page.locator('[data-group-target="pets"]').getAttribute("aria-pressed") !== "true") await t.page.locator('[data-group-target="pets"]').tap();
    if (await t.page.evaluate(() => document.body.dataset.page) !== page(scene)) await t.page.locator(`[data-page-target="${page(scene)}"]`).tap();
    await t.page.waitForFunction((name) => (name === "fish" ? fishTank : petBoards[name]).active, page(scene));
    if (scene !== "indoors") return;
    // Everyone goes home, and the scene turns to look out of the doors.
    for (let i = 0; i < 6; i += 1) {
      await t.page.evaluate(() => document.querySelector("#barn-screen .barn-door").click());
      await wait(60);
    }
    await t.page.waitForFunction(() => petBoards.barn.debug().barn.indoors, null, { timeout: 9000 });
  };
  const spot = ({ stage }, gift) => ({ x: stage.left + gift.x, y: stage.top + gift.y - gift.h / 2 });
  const open = async (t, scene, i) => {
    // Once more if an animal was just passing.
    for (let turn = 0; ; turn += 1) {
      const seen = await look(t, scene);
      if (seen.gifts[i].open) return seen;
      assert.ok(turn < 6, `present ${i} opens ${JSON.stringify(seen.gifts[i])}`);
      if (turn) await wait(700);
      await t.tap(spot(seen, seen.gifts[i]));
      await wait(80);
    }
  };

  const everyOne = async (viewport) => {
    const t = await openAtChristmas(browser, viewport, "puppy");
    for (const scene of SCENES) {
      const label = `${viewport.label} ${scene}`;
      await go(t, scene);
      let seen = await look(t, scene);
      // The kittens have a stocking each too.
      const count = scene === "kittens" ? 7 : 4;
      assert.deepEqual([seen.gifts.filter((gift) => !gift.stocking).length, seen.gifts.length, seen.wrapped, seen.toys.length], [4, count, count, 0], `${label}: four presents, wrapped, and any stockings full`);
      assert.equal(new Set(seen.gifts.map((gift) => gift.toy)).size, count, `${label}: a different toy in each`);
      const { stage } = seen;
      assert.ok(seen.gifts.every((gift) => gift.x - gift.w / 2 > 0 && gift.x + gift.w / 2 < stage.width && gift.y < stage.height), `${label}: all on the stage`);
      for (let i = 0; i < count; i += 1) {
        await open(t, scene, i).catch((error) => { throw new Error(`${label}: ${error.message}`); });
        // The first present, and the first and last stockings.
        if (![0, 4, 6].includes(i)) continue;
        // Up and at its biggest: all of it shows.
        await t.page.waitForFunction(([name, i]) => (name === "fish" ? fishTank : petBoards[name]).festive.debug().gifts[i].popping, [page(scene), i], { timeout: 1500 })
          .catch(async () => assert.fail(`${label}: the toy is not up ${JSON.stringify(await look(t, scene))}`));
        await wait(650);
        const toy = (await look(t, scene)).toys.filter((one) => one.up).at(-1);
        assert.ok(toy.up && toy.drawn && toy.width >= 80, `${label}: the toy pops up ${JSON.stringify(toy)}`);
        assert.ok(toy.left > stage.left - 8 && toy.right < stage.left + stage.width + 8 && toy.top > stage.top - 10 && toy.bottom < stage.top + stage.height + 8, `${label}: all of it on the stage ${JSON.stringify([toy, stage])}`);
        const [above, thought] = await t.page.evaluate(() => [".festive-front > .toy", ".pet-thought"].map((one) => Number(getComputedStyle(document.querySelector(one)).zIndex)));
        assert.ok(above > thought, `${label}: in front of what the pet is thinking ${above} ${thought}`);
        if (i < 4) continue;
        const button = await t.page.locator("#kittens-screen .pet-game").boundingBox();
        const inset = toy.width * 0.1;
        assert.ok(toy.right - inset <= button.x || toy.top + inset >= button.y + button.height, `${label}: a treat pops up clear of the button ${JSON.stringify([toy, button])}`);
      }
      await t.page.waitForFunction((name) => (name === "fish" ? fishTank : petBoards[name]).festive.debug().gifts.every((gift) => gift.open && !gift.popping), page(scene), { timeout: 5000 });
      seen = await look(t, scene);
      assert.deepEqual([seen.toys.length, seen.wrapped, seen.scraps], [count, 0, 0], `${label}: all the toys under the tree and no paper left`);
      assert.ok(seen.toys.every((toy) => !toy.up && toy.drawn && toy.width < stage.width * 0.2), `${label}: small again ${JSON.stringify(seen.toys)}`);
      const said = await t.spoken();
      assert.ok(said.includes(seen.gifts[0].audio) && said.includes(seen.gifts[3].audio), `${label}: named by their recordings`);
    }
    const heard = await t.sounds();
    assert.deepEqual(["unwrap", "stocking"].map((name) => heard.filter((sound) => sound === `festive.${name}`).length), [4 * SCENES.length, 3]);
    assert.deepEqual(t.errors, []);
    await t.context.close();
  };

  const again = async () => {
    const t = await openAtChristmas(browser, TABLET, "horse");
    const first = (await look(t, "horse")).gifts;
    await open(t, "horse", 0);
    await open(t, "horse", 2);
    await t.page.waitForFunction(() => petBoards.horse.festive.debug().gifts.every((gift) => !gift.popping));
    // A tap on the toy: up it comes again, and says its name.
    let said = (await t.spoken()).length;
    await t.tap(spot(await look(t, "horse"), first[0]));
    await wait(300);
    assert.deepEqual((await t.spoken()).slice(said), [first[0].audio], "a toy says its name again");
    assert.equal((await t.sounds()).filter((sound) => sound === "festive.unwrap").length, 2, "with no paper to tear");
    await t.page.waitForFunction(() => petBoards.horse.festive.debug().gifts.every((gift) => !gift.popping));
    await age(t, "horse", 20);
    await wait(300);
    let gifts = (await look(t, "horse")).gifts;
    assert.deepEqual(gifts.map((gift) => gift.open), [true, false, true, false], "still out after a good while");
    await age(t, "horse", 5);
    await t.page.waitForFunction(() => petBoards.horse.festive.debug().gifts.every((gift) => !gift.open), null, { timeout: 7000 });
    await wait(1000);
    let seen = await look(t, "horse");
    gifts = seen.gifts;
    assert.deepEqual([seen.wrapped, seen.toys.length], [4, 0], "new presents by themselves");
    for (const i of [0, 2]) assert.ok(gifts[i].toy !== first[i].toy && gifts[i].paper !== first[i].paper, `a new one ${JSON.stringify([first[i], gifts[i]])}`);
    assert.deepEqual([gifts[1].toy, gifts[3].toy], [first[1].toy, first[3].toy], "the others were left alone");
    assert.equal(new Set(gifts.map((gift) => gift.toy)).size, 4);
    await open(t, "horse", 0);
    // Left in the middle: it stays out, and says nothing on the next tab.
    await open(t, "horse", 1);
    await t.open("turtle");
    seen = await look(t, "horse");
    assert.deepEqual([seen.gifts.map((gift) => gift.open), seen.gifts.some((gift) => gift.popping), seen.scraps], [[true, true, false, false], false, 0], "left, everything settles");
    said = (await t.spoken()).length;
    await wait(500);
    assert.ok(!(await t.spoken()).slice(said).some((line) => /alphabet|robot/.test(line)), "and is not named on the next tab");
    // Away long enough: new ones are waiting.
    await age(t, "horse", 40);
    assert.equal((await look(t, "horse")).gifts.filter((gift) => gift.open).length, 2, "nothing happens while away");
    await t.open("horse");
    await wait(1100);
    assert.equal((await look(t, "horse")).wrapped, 4, "and new ones are there on return");
    // The scene is painted anew: the toys stay out.
    await open(t, "horse", 3);
    await t.page.setViewportSize({ width: 1340, height: 800 });
    await wait(400);
    assert.deepEqual((await look(t, "horse")).gifts.map((gift) => gift.open), [false, false, false, true], "turned, the same one is open");
    // A tap on one counts as play.
    await t.page.evaluate(() => { lastInteractionAt = 0; });
    await open(t, "horse", 1);
    assert.ok(await t.page.evaluate(() => lastInteractionAt) > 0, "opening one is play");
    assert.deepEqual(t.errors, []);
    await t.context.close();
  };

  // The kittens' stockings: a treat peeks out of each until it is full again.
  const stockings = async () => {
    const t = await openAtChristmas(browser, TABLET, "kittens");
    const first = (await look(t, "kittens")).gifts;
    await open(t, "kittens", 5);
    await t.page.waitForFunction(() => petBoards.kittens.festive.debug().gifts.every((gift) => !gift.popping));
    const shows = () => t.page.evaluate(() => {
      const box = (one) => one.getBoundingClientRect().toJSON();
      const root = document.querySelector("#kittens-screen .pet-stage");
      const empty = [...root.querySelectorAll(".stocking:not([hidden])")];
      return { empty: empty.map(box), full: root.querySelectorAll(".gift:not([hidden])").length, treat: [...root.querySelectorAll(".toy:not([hidden])")].map((toy) => ({ ...box(toy), behind: toy.nextElementSibling === empty[0] })) };
    });
    let seen = await shows();
    assert.deepEqual([seen.empty.length, seen.full, seen.treat.length], [1, 6, 1], "one is empty");
    const [treat] = seen.treat;
    const { stage } = await look(t, "kittens");
    const top = stage.top + first[5].y - first[5].h;
    assert.ok(treat.behind && treat.top < top - 10 && treat.bottom > top + 4 && treat.bottom < top + first[5].h * 0.4, `its treat peeks out of the top ${JSON.stringify([treat, top, first[5]])}`);
    // Tapped again, anywhere on it, it comes out again and says its name.
    const said = (await t.spoken()).length;
    await t.tap(spot(await look(t, "kittens"), first[5]));
    await wait(300);
    assert.deepEqual((await t.spoken()).slice(said), [first[5].audio]);
    await t.page.waitForFunction(() => petBoards.kittens.festive.debug().gifts.every((gift) => !gift.popping));
    await age(t, "kittens", 40);
    await wait(1200);
    seen = await shows();
    const gifts = (await look(t, "kittens")).gifts;
    assert.deepEqual([seen.empty.length, seen.full, seen.treat.length], [0, 7, 0], "and is full again after a while");
    assert.notEqual(gifts[5].toy, first[5].toy, "of something else");
    assert.deepEqual([gifts[4].toy, gifts[6].toy], [first[4].toy, first[6].toy]);
    // Left as it opens: it stays empty and all is still.
    await open(t, "kittens", 6);
    await t.open("turtle");
    const left = await look(t, "kittens");
    assert.deepEqual([left.gifts[6].open, left.gifts[6].popping, left.scraps, (await shows()).empty.length], [true, false, 0, 1]);
    // A game's touches are the game's.
    await t.open("kittens");
    await t.page.evaluate(() => petBoards.kittens.action("game"));
    await t.tap(spot(await look(t, "kittens"), first[4]));
    assert.equal((await look(t, "kittens")).gifts[4].open, false, "no stockings in the middle of a game");
    assert.deepEqual(t.errors, []);
    await t.context.close();
  };

  const touches = async () => {
    const t = await openAtChristmas(browser, TABLET, "puppy");
    // Beside a present, but not on it, is near enough.
    let seen = await look(t, "puppy");
    const near = seen.gifts[3];
    await t.tap({ x: seen.stage.left + near.x, y: seen.stage.top + near.y + 8 });
    await wait(80);
    assert.equal((await look(t, "puppy")).gifts[3].open, true, "just under it opens it");
    // The puppy led in front of the others keeps the touches on it.
    const [, , middle] = seen.gifts;
    const to = { x: seen.stage.left + middle.x, y: seen.stage.top + middle.y + 30 };
    await t.press(1, { x: to.x, y: to.y + 200 });
    await t.glide(1, t.line({ x: to.x, y: to.y + 200 }, to, 12));
    await wait(1800);
    await t.lift(1);
    await wait(200);
    const covered = await t.page.evaluate((gift) => {
      const { origin } = petBoards.puppy.debug();
      const canvas = document.querySelector("#puppy-screen .pet-sprite.puppy") || document.querySelector("#puppy-screen .pet-sprite");
      const rect = canvas.getBoundingClientRect();
      const x = Math.round((origin.left + gift.x - rect.left) * canvas.width / rect.width);
      const y = Math.round((origin.top + gift.y - gift.h / 2 - rect.top) * canvas.height / rect.height);
      return { className: canvas.className, alpha: canvas.getContext("2d").getImageData(x, y, 1, 1).data[3] };
    }, middle);
    const mark = (await t.debug()).notes;
    await t.tap(spot(seen, middle));
    seen = await look(t, "puppy");
    const notes = since(await t.debug(), mark).filter((note) => note.startsWith("tap"));
    assert.deepEqual([notes[0], seen.gifts[2].open], covered.alpha > 100 ? ["tap puppy", false] : ["tap gift", true], `what shows is what is touched ${JSON.stringify(covered)}`);
    // A game's touches are the game's.
    await t.open("turtle");
    await t.page.evaluate(() => petBoards.turtle.action("game"));
    seen = await look(t, "turtle");
    await t.tap(spot(seen, seen.gifts[0]));
    assert.equal((await look(t, "turtle")).gifts[0].open, false, "no presents in the middle of a game");
    assert.deepEqual(t.errors, []);
    await t.context.close();
  };

  const still = async () => {
    const t = await openAtChristmas(browser, TABLET, "turtle");
    await t.page.emulateMedia({ reducedMotion: "reduce" });
    await open(t, "turtle", 0);
    await wait(500);
    const early = await look(t, "turtle");
    await wait(600);
    const later = await look(t, "turtle");
    assert.equal(early.scraps + later.scraps, 0, "no paper flies with reduced motion");
    assert.ok(Math.abs(early.toys[0].left - later.toys[0].left) < 1 && Math.abs(early.toys[0].width - later.toys[0].width) < 1, "and the toy keeps still");
    // Every toy has its picture and its recording, the Alphabet's own.
    const missing = await t.page.evaluate(async () => {
      const alphabet = (await (await fetch("alphabet.json")).json()).flatMap((card) => card.items);
      const bad = await Promise.all([...Festive.TOYS, ...Festive.TREATS].map(async ({ name, image, audio }) => {
        const found = await Promise.all([image, audio].map(async (path) => (await fetch(path)).ok));
        const card = alphabet.find((item) => item.image === image);
        return found.every(Boolean) && (!card || card.audio === audio) && (card || image.includes("robots/")) ? null : name;
      }));
      return bad.filter(Boolean);
    });
    assert.deepEqual(missing, [], "toys with nothing missing");
    await t.context.close();
  };
  await Promise.all([again(), stockings(), touches(), still()]);
  await Promise.all(VIEWPORTS.map(everyOne));
}

async function checkFingers(browser) {
  const t = await openPets(browser, TABLET, "puppy");
  let state = await t.until("the puppy settles", (value) => value.state === "idle" && value.puppy.hop === 0, 3000);
  const before = state.notes;
  // A palm on the puppy, lifted quickly or moved: nothing.
  const r = state.rects.puppy;
  const palm = t.at(state, r.x, r.y);
  await t.tap(palm, 5, { radiusX: 50, radiusY: 50 });
  await t.press(6, palm, { radiusX: 50, radiusY: 50 });
  await t.glide(6, t.line(palm, { x: palm.x + 60, y: palm.y }, 8), 20);
  await t.lift(6);
  state = await t.debug();
  assert.deepEqual(since(state, before).filter((entry) => !entry.startsWith("puppy ")), [], "a palm does nothing");
  assert.equal(state.state, "idle");
  // A palm resting still on the grass sends no moves: still nothing.
  {
    const mark = state.notes;
    const grass = t.at(state, state.puppy.x < state.width / 2 ? state.geo.right : state.geo.left, (state.geo.top + state.geo.bottom) / 2);
    await t.press(6, grass, { radiusX: 50, radiusY: 50 });
    await wait(600);
    assert.deepEqual((await t.debug()).fingers, [], "a resting palm is let go");
    await t.lift(6);
    state = await t.debug();
    assert.deepEqual(since(state, mark).filter((entry) => !entry.startsWith("puppy ")), [], "a resting palm leads nothing");
  }
  // The grip band: a tap there is not a tap on the grass.
  await t.tap({ x: 20, y: state.origin.top + state.height / 2 });
  await t.tap({ x: TABLET.width / 2, y: TABLET.height - 20 });
  await wait(200);
  state = await t.debug();
  assert.equal(state.state, "idle", "the band does nothing");
  assert.deepEqual(state.fingers, []);
  assert.deepEqual(t.errors, []);
  await t.context.close();
  console.log("fingers: palms and the grip band do nothing");
}

async function checkLife(browser) {
  const t = await openPets(browser, TABLET, "kittens");
  let state = await t.debug();
  assert.ok(state.running, "the kittens move while showing");
  // Purring, then off to another tab: the loop stops and so does the purr.
  const body = state.rects.body;
  const a = t.at(state, body.x - body.rx * 0.3, body.y - body.ry * 0.4);
  const b = t.at(state, body.x + body.rx * 0.3, body.y - body.ry * 0.4);
  await t.press(1, a);
  await t.glide(1, t.line(a, b, 10), 20);
  await t.until("she purrs", (value) => value.mother.purring, 1000);
  await t.lift(1);
  await t.clearSounds();
  await t.open("puppy");
  state = await t.debug("kittens");
  assert.equal(state.running, false, "the kittens stop when the tab is left");
  assert.ok((await t.sounds()).includes("kittens.purr false"), "the purr stops with them");
  assert.ok((await t.debug("puppy")).running, "the puppy runs instead");
  const puppyFrames = (await t.debug("puppy")).frames;
  await wait(200);
  // Dimmed: nothing runs.
  await t.page.evaluate(() => showIdleDim());
  await wait(300);
  const dimmed = await t.debug("puppy");
  assert.equal(dimmed.running, false, "dimming stops the puppy");
  await wait(300);
  assert.equal((await t.debug("puppy")).frames, dimmed.frames, "no frames while dimmed");
  assert.ok(dimmed.frames > puppyFrames, "it was running before");
  await t.wake();
  await t.page.waitForFunction(() => petBoards.puppy.debug().running);
  // A long stroke keeps the screen awake: strokes count as play.
  const stamp = await t.page.evaluate(() => typeof lastInteractionAt === "number" ? lastInteractionAt : null);
  state = await t.debug("puppy");
  const r = state.rects.puppy;
  const p = t.at(state, r.x - r.rx * 0.3, r.y);
  const q = t.at(state, r.x + r.rx * 0.3, r.y);
  await t.press(2, p);
  for (let i = 0; i < 6; i += 1) {
    await t.glide(2, t.line(p, q, 6), 25);
    await t.glide(2, t.line(q, p, 6), 25);
  }
  await t.lift(2);
  if (stamp !== null) {
    const later = await t.page.evaluate(() => lastInteractionAt);
    assert.ok(later > stamp, "petting counts as play");
  }
  assert.deepEqual(t.errors, []);
  await t.context.close();
  console.log("life: leaving and dimming stop the loop and the purr; petting keeps the screen awake");
}

async function checkRecordings(browser) {
  // The yip's first download fails, as a flaky network at boot might.
  let yipRequests = 0;
  const t = await openPets(browser, TABLET, "puppy", (context) => context.route("**/audio/pets/puppy-yip.mp3", (route) => {
    yipRequests += 1;
    return yipRequests === 1 ? route.abort() : route.continue();
  }));
  // The other recordings load; the yip's is gone, unless the puppy's hello
  // yip already wanted it again.
  await t.page.waitForFunction(() => PET_CLIPS.every((name) => name === "puppy-yip" || petClipBuffers.get(name)), null, { timeout: 8000 });
  await t.page.waitForFunction(() => !petClipBuffers.has("puppy-yip") || petClipBuffers.get("puppy-yip"), null, { timeout: 8000 });
  assert.ok(yipRequests >= 1, "the yip was asked for");
  // The next yip is made up, and fetches the recording again; once is
  // enough.
  if (yipRequests === 1) await t.page.evaluate(() => petSounds.puppy.yip());
  await t.page.waitForFunction(() => PET_CLIPS.every((name) => petClipBuffers.get(name)), null, { timeout: 8000 });
  assert.equal(yipRequests, 2, "a failed recording is fetched again when wanted");
  // Each clip decodes, and is the length of a short sound.
  const lengths = await t.page.evaluate(() => Object.fromEntries(PET_CLIPS.map((name) => [name, +petClipBuffers.get(name).duration.toFixed(2)])));
  Object.entries(lengths).forEach(([name, seconds]) => {
    assert.ok(seconds > 0.1 && seconds < ({ "cat-purr": 6, "jingle-bells": 8 }[name] || 2), `${name} is a short sound (${seconds} s)`);
  });
  // Which recordings play, and whether each has ended.
  await t.page.evaluate(() => {
    window.clipLog = [];
    const play = playPetClip;
    playPetClip = (name, options) => {
      const source = play(name, options);
      if (source) {
        const entry = { name, loop: source.loop, ended: false };
        source.addEventListener("ended", () => { entry.ended = true; });
        window.clipLog.push(entry);
      }
      return source;
    };
  });
  const clips = () => t.page.evaluate(() => window.clipLog.map((entry) => ({ ...entry })));
  let state = await t.until("the puppy settles", (value) => value.state === "idle" && value.puppy.hop === 0, 3000);
  await t.tap(t.at(state, state.rects.puppy.x, state.rects.puppy.y));
  await t.until("the puppy hops", (value) => value.puppy.hop > 4, 1000);
  assert.deepEqual((await clips()).map((entry) => entry.name), ["puppy-yip"], "the yip is the recording");
  await wait(400);
  assert.ok((await clips())[0].ended, "and it plays out");

  await t.open("kittens");
  state = await t.debug();
  const kitten = state.kittens[2];
  await t.tap(t.at(state, kitten.hit.x, kitten.hit.y));
  await t.until("it mews", (value) => value.kittens[2].state === "mew", 800);
  assert.ok((await clips()).some((entry) => entry.name === "kitten-mew-3"), "the third kitten has its own mew");

  const body = state.rects.body;
  const a = t.at(state, body.x - body.rx * 0.3, body.y - body.ry * 0.4);
  const b = t.at(state, body.x + body.rx * 0.3, body.y - body.ry * 0.4);
  await t.press(1, a);
  await t.glide(1, t.line(a, b, 10), 20);
  await t.until("she purrs", (value) => value.mother.purring, 1000);
  const purr = () => clips().then((list) => list.filter((entry) => entry.name === "cat-purr" && entry.loop));
  assert.equal((await purr()).length, 1, "the purr is the recording, looping");
  // Longer than the recording: it keeps going round.
  for (let i = 0; i < 26; i += 1) await t.glide(1, t.line(i % 2 ? b : a, i % 2 ? a : b, 10), 20);
  assert.equal((await purr())[0].ended, false, "still purring past the recording's end");
  await t.open("puppy");
  await wait(600);
  assert.equal((await purr())[0].ended, true, "the purr stops when the tab is left");
  await t.lift(1);
  // The frog's ribbit is its recording.
  await t.open("turtle");
  state = await t.until("the frog sits", (value) => value.frog?.state === "sit", 3000);
  await t.tap(t.at(state, state.rects.frog.x, state.rects.frog.y));
  await t.until("it croaks", (value) => value.frog.state === "croak", 800);
  assert.ok((await clips()).some((entry) => entry.name === "frog-ribbit"), "the ribbit is the recording");
  await t.open("horse");
  state = await t.debug();
  await t.tap(t.at(state, state.pony.x, state.pony.y - 79 * state.pony.size));
  assert.ok((await clips()).some((entry) => entry.name === "horse-neigh"), "the whinny is the recording");
  await t.open("puppy");
  await wait(150);
  assert.ok((await clips()).find((entry) => entry.name === "horse-neigh").ended, "the whinny stopped on leaving");
  assert.deepEqual(t.errors, []);
  await t.context.close();
  console.log("recordings:", JSON.stringify(lengths));
}

async function checkPaint(browser) {
  const t = await openPets(browser, TABLET, "puppy");
  const rates = {};
  for (const pet of PETS) {
    await t.open(pet);
    await wait(pet === "turtle" ? 2500 : 600);
    const first = await t.debug();
    await wait(3000);
    const second = await t.debug();
    const frames = second.frames - first.frames;
    const redraws = Object.fromEntries(Object.keys(second.redraws).map((name) => [name, second.redraws[name] - first.redraws[name]]));
    rates[pet] = { frames, redraws };
    Object.entries(redraws).forEach(([name, count]) => {
      assert.ok(count <= frames, `${pet}: ${name} draws at most once a frame (${count} in ${frames})`);
    });
    // The still parts are not drawn again.
    ["puppy-bowl", "puppy-shadow", "turtle-shadow", "bed-rim", "ball", "ball-shadow", "horse-shadow", "muck-tub", "stall-pile"].forEach((name) => {
      if (name in redraws) assert.ok(redraws[name] <= 1, `${pet}: ${name} stays drawn (${redraws[name]})`);
    });
    // The sitting frog breathes and blinks: a few drawings a second.
    if ("frog" in redraws) assert.ok(redraws.frog <= 27, `the sitting frog is drawn about eight times a second at most (${redraws.frog} in 3 s)`);
  }
  // Resting kittens and their mother are drawn about eight times a second
  // at most (3 s here).
  const kittens = rates.kittens;
  Object.entries(kittens.redraws).forEach(([name, count]) => {
    if (name !== "bed-rim") assert.ok(count <= 27, `${name} is drawn at most about eight times a second (${count} in 3 s)`);
  });
  console.log("paint:", JSON.stringify(rates));
  assert.deepEqual(t.errors, []);
  await t.context.close();

  // Busy pets, drawn at most about twenty times a second; and the check can
  // see a pet drawn every time it changes.
  const busy = await busyRedraws(browser, false);
  const uncapped = await busyRedraws(browser, true);
  Object.entries(busy).forEach(([pet, { perSecond, framesPerSecond }]) => {
    assert.ok(framesPerSecond > 50, `${pet} moves every frame (${framesPerSecond} a second)`);
    assert.ok(perSecond <= BUSY_DRAWS_PER_S, `busy ${pet} is drawn at most about twenty times a second (${perSecond})`);
    assert.ok(uncapped[pet].perSecond > BUSY_DRAWS_PER_S + 5, `without the limit, the busy ${pet} would be drawn more (${uncapped[pet].perSecond})`);
  });
  console.log("busy paint:", JSON.stringify({ busy, uncapped }));
}

// Drawings a second of a busy pet: twenty, plus a few blinks and turns
// (each drawn at once, and starting the wait again).
const BUSY_DRAWS_PER_S = 25;

async function busyRedraws(browser, uncapped) {
  // The fault: every change drawn at once, as before the limit.
  const setup = uncapped ? (context) => context.route("**/pet-kit.js", async (route) => {
    const response = await route.fetch();
    const body = await response.text();
    assert.ok(body.includes("const MOTION_GAP = 0.04;"), "the limit to take out is there");
    await route.fulfill({ response, body: body.replace("const MOTION_GAP = 0.04;", "const MOTION_GAP = 0;") });
  }) : null;
  const t = await openPets(browser, TABLET, "puppy", setup);
  const scenes = [
    ["puppy", "puppy", () => petBoards.puppy.check("bored"), (state) => state.state === "chase"],
    ["turtle", "turtle", () => petBoards.turtle.action("feed"), (state) => ["toLeaf", "eat"].includes(state.state)],
  ];
  const out = {};
  for (const [pet, sprite, start, going] of scenes) {
    await t.open(pet);
    await wait(pet === "turtle" ? 2500 : 600);
    await t.page.evaluate(start);
    await t.until(`${pet} gets going`, going, 2000);
    out[pet] = await t.page.evaluate(([page, name]) => new Promise((resolve) => {
      const board = petBoards[page];
      const first = board.debug();
      const began = performance.now();
      setTimeout(() => {
        const second = board.debug();
        const seconds = (performance.now() - began) / 1000;
        resolve({
          perSecond: Math.round(((second.redraws[name] - first.redraws[name]) / seconds) * 10) / 10,
          framesPerSecond: Math.round((second.frames - first.frames) / seconds),
          state: second.state,
        });
      }, 2000);
    }), [pet, sprite]);
  }
  assert.deepEqual(t.errors, []);
  await t.context.close();
  return out;
}

// The puppy's poops: they pile up while no one is here, it squats and
// leaves one when one comes due (and a while after a meal), and the scooper
// scoops them (dragged over them, or sent by a tap) and tips them into the
// trash can.
const PUPPY_KEY = "animal-sounds-puppy-v1";
const KIOSK = { label: "kiosk", width: 602, height: 1007 };

// A puppy last seen `hours` ago with its next poop due an hour and a half
// after that, as the page that saved it would have left it.
function agedPuppy(hours) {
  return (context) => context.addInitScript(([key, ago]) => {
    if (sessionStorage.getItem("aged")) return;
    sessionStorage.setItem("aged", "1");
    const now = Date.now();
    localStorage.setItem(key, JSON.stringify({
      v: 1, kind: "puppy", bornAt: now - ago - 60000, updatedAt: now - ago, needs: { hunger: 0, mud: 0, play: 0 },
      goodMs: 0, caredAt: { hunger: 0, mud: 0, play: 0 }, best: 0,
      poops: [], poopsWaiting: 0, poopAt: now - ago + 90 * 60000, mealPoopAt: 0, poopedAt: 0, scooped: 0, cleanedAt: 0,
    }));
  }, [PUPPY_KEY, hours * 3600 * 1000]);
}

const saved = (t) => t.page.evaluate((key) => JSON.parse(localStorage.getItem(key)), PUPPY_KEY);

// Poops on the grass where they should be: in the yard, clear of the bowl,
// spread out, each drawn.
async function assertPoopsLaidOut(t, label, state) {
  const L = state.geo.unit;
  const area = state.poopArea;
  for (const one of state.poops) {
    assert.ok(one.x >= area.left - 0.5 && one.x <= area.right + 0.5 && one.y >= area.top - 0.5 && one.y <= area.bottom + 0.5, `${label}: in the yard ${JSON.stringify(one)}`);
    const bowl = state.rects.bowl;
    assert.ok(((one.x - bowl.x) / bowl.rx) ** 2 + ((one.y - L * 0.06 - bowl.y) / bowl.ry) ** 2 > 1, `${label}: not in the bowl ${JSON.stringify(one)}`);
  }
  let closest = Infinity;
  state.poops.forEach((a, i) => state.poops.slice(i + 1).forEach((b) => { closest = Math.min(closest, Math.hypot(a.x - b.x, a.y - b.y)); }));
  if (state.poops.length > 1) assert.ok(closest >= L * 0.3, `${label}: spread out (closest two ${Math.round(closest)} px, unit ${Math.round(L)})`);
  // Each one on the stage: a shown sprite with ink in it.
  const drawn = await t.page.evaluate(() => [...document.querySelectorAll("#puppy-screen .pet-sprite.poop")].filter((canvas) => !canvas.hidden).map((canvas) => {
    const data = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
    let inked = 0;
    for (let k = 3; k < data.length; k += 4) if (data[k] > 200) inked += 1;
    return inked;
  }));
  assert.equal(drawn.length, state.poops.length, `${label}: each poop is shown`);
  drawn.forEach((inked) => assert.ok(inked > 60, `${label}: each poop is drawn (${inked} px)`));
}

// Taps a point on something (the poop nearest a spot, the can or the
// scooper) where the tap lands on it, not on the puppy in front of it,
// sending the puppy away first if it covers it.
async function tapOn(t, find, press = null) {
  const hitAt = (x, y) => t.page.evaluate(([px, py]) => petBoards.puppy.check("hit", px, py), [x, y]);
  const seen = [];
  for (let tries = 0; tries < 3; tries += 1) {
    const state = await t.debug();
    const { r, wants } = find(state);
    seen.push({ r, hits: [], puppy: state.rects.puppy, ball: state.rects.ball, scooper: { ...state.rects.scooper, mode: state.scooper.mode }, state: state.state });
    for (const [dx, dy] of [[0, 0], [0, 0.6], [0.6, 0], [-0.6, 0], [0, -0.6], [0.5, 0.5], [-0.5, 0.5]]) {
      const x = r.x + dx * (r.r ?? r.rx);
      const y = r.y + dy * (r.r ?? r.ry);
      const hit = await hitAt(x, y);
      seen[tries].hits.push(hit?.id ?? null);
      if (wants(hit)) {
        if (press) return { state, point: { x, y } };
        await t.tap(t.at(state, x, y));
        return null;
      }
    }
    // Covered: a tap on bare grass sends the puppy there, the clear spot
    // furthest from what is to be tapped. (On a narrow stage no spot is a
    // whole unit away from it, so none is ruled out for being too close.)
    const { geo } = state;
    const spots = [0.1, 0.5, 0.9].map((f) => geo.left + (geo.right - geo.left) * f)
      .flatMap((x) => [0.1, 0.5, 0.9].map((f) => ({ x, y: geo.top + (geo.bottom - geo.top) * f })))
      .sort((a, b) => Math.hypot(b.x - r.x, b.y - r.y) - Math.hypot(a.x - r.x, a.y - r.y));
    for (const spot of spots) {
      if (!(await hitAt(spot.x, spot.y))) {
        await t.tap(t.at(state, spot.x, spot.y));
        break;
      }
    }
    await wait(1500);
  }
  throw new Error(`nothing to tap: ${JSON.stringify(seen)}`);
}

function tapPoop(t, spot) {
  return tapOn(t, (state) => {
    let index = -1;
    state.poops.forEach((one, k) => {
      if (index < 0 || Math.hypot(one.x - spot.x, one.y - spot.y) < Math.hypot(state.poops[index].x - spot.x, state.poops[index].y - spot.y)) index = k;
    });
    assert.ok(index >= 0, "a poop to tap");
    return { r: state.rects.poops[index], wants: (hit) => hit?.id === "poop" && hit.index === index };
  });
}

const tapCan = (t) => tapOn(t, (state) => ({ r: state.rects.can, wants: (hit) => hit?.id === "can" }));
const tapScooper = (t) => tapOn(t, (state) => ({ r: state.rects.scooper, wants: (hit) => hit?.id === "scooper" }));
// Where a finger can take hold of the scooper (stage pixels), and the
// state then.
// Taken just after a hint's hop, so none starts before the finger lands.
async function scooperGrip(t) {
  await t.until("a hint hop", (value) => value.scooper.lift > 0, 7000);
  await t.until("the hop over", (value) => value.scooper.lift === 0, 1500);
  return tapOn(t, (state) => ({ r: state.rects.scooper, wants: (hit) => hit?.id === "scooper" }), true);
}

async function checkPoops(browser) {
  const L0 = PetCare.KINDS.puppy.poops;

  // Away for ten hours, then for three days: the poops that came are on the
  // grass at once (no squatting), as many as came, a yardful at most.
  for (const [hours, count] of [[10, Math.floor((10 * 60) / 90)], [72, L0.most]]) {
    const t = await openPets(browser, KIOSK, "puppy", agedPuppy(hours));
    const state = await t.until(`${hours} h away: the poops are there`, (value) => value.poops?.length === count && value.poopCare.waiting === 0, 3000);
    assert.ok(state.poops.every((one) => !one.fresh), `${hours} h: there already, not popping in`);
    assert.ok(!["toPoop", "poop"].includes(state.state), `${hours} h: no squatting for the ones that came while away`);
    await assertPoopsLaidOut(t, `${hours} h away`, state);
    const kept = await saved(t);
    assert.equal(kept.poops.length, count, `${hours} h: saved on the grass`);
    assert.equal(kept.poopsWaiting, 0);
    // The scooper hops now and then while poop waits.
    await t.until(`${hours} h: the scooper hops as a hint`, (value) => value.scooper.lift > 0, 7000);
    assert.deepEqual(t.errors, []);
    await t.context.close();
  }

  const t = await openPets(browser, KIOSK, "puppy");
  let state = await t.debug();
  assert.equal(state.poops.length, 0, "a new puppy has not pooped");
  assert.deepEqual(await t.page.evaluate(() => petBoards.puppy.check("poop-art")), [], "the can, the scooper and a poop fit their canvases");
  // The scooper leans on the can, at the back of the yard on the left.
  assert.equal(state.scooper.mode, "rest");
  assert.ok(state.can.x < state.geo.width * 0.3 && state.can.y < state.geo.top, `the can at the back on the left ${JSON.stringify(state.can)}`);
  assert.ok(Math.abs(state.scooper.x - state.can.x) < state.can.w * 1.2 && Math.abs(state.scooper.y - state.can.y) < state.can.w * 0.3, "the scooper by the can");

  // A meal: a poop comes a while later. Brought forward, the puppy trots to
  // a clear spot, squats, and leaves it behind it.
  await t.page.evaluate(() => petBoards.puppy.action("feed"));
  state = await t.until("it eats up", (value) => value.bowl.kibble === 0 && value.state === "idle", 12000);
  const now = await t.page.evaluate(() => Date.now());
  assert.ok(Math.abs(state.poopCare.mealPoopAt - (now + L0.afterMealMs)) < 3000, `a poop is coming after the meal (${state.poopCare.mealPoopAt - now} ms)`);
  await t.clearSounds();
  await t.page.evaluate(() => { window.spokenLog.length = 0; });
  await t.page.evaluate(() => petBoards.puppy.check("poop-due", { inMs: 3600000, mealInMs: 0 }));
  state = await t.until("off it goes to poop", (value) => value.state === "toPoop", 4000);
  state = await t.until("it squats", (value) => value.state === "poop", 6000);
  const squatAt = Date.now();
  const face = state.puppy.face;
  state = await t.until("plop", (value) => value.poops.length === 1, 4000);
  const squat = Date.now() - squatAt;
  assert.ok(squat >= 1100, `a squat first (${squat} ms)`);
  const poop = state.poops[0];
  const s = state.geo.unit * state.look.size;
  assert.ok(poop.fresh, "it pops as it lands");
  assert.ok(Math.sign(poop.x - state.puppy.x) === -face || Math.abs(poop.x - state.puppy.x) < 2, `behind it (poop ${Math.round(poop.x)}, puppy ${Math.round(state.puppy.x)} facing ${face})`);
  assert.ok(Math.abs(poop.x - state.puppy.x) < s * 0.9 && Math.abs(poop.y - state.puppy.y) < s * 0.2, "right behind it");
  assert.ok((await t.sounds()).includes("puppy.plop"), "a plop");
  await t.page.waitForFunction(() => window.spokenLog.some((line) => /audio\/puppy\/pooped-\d\.mp3/.test(line)), null, { timeout: 2000 });
  state = await t.until("it trots off", (value) => !["toPoop", "poop"].includes(value.state), 2000);
  assert.equal(state.poopCare.mealPoopAt, 0, "that was the meal's");
  assert.equal((await saved(t)).poops.length, 1, "saved");
  await assertPoopsLaidOut(t, "after the plop", state);

  // Dragged: the scooper stays where it was under the finger, scoops the
  // poops it passes over (three at most), and opens the can's lid when it
  // comes over it full.
  await t.page.evaluate(() => petBoards.puppy.check("poops", 3));
  await t.page.evaluate(() => recordInteraction());
  await wait(300);
  assert.equal((await t.debug()).poops.length, 4);
  const pan = (value) => ({ x: value.scooper.x, y: value.scooper.y });
  let held = await scooperGrip(t);
  state = held.state;
  const grip = held.point;
  const down = t.at(state, grip.x, grip.y);
  const offset = { x: state.scooper.x - grip.x, y: state.scooper.y - grip.y };
  const fingerFor = (point) => t.at(state, point.x - offset.x, point.y - offset.y);
  // Sorted so the drag goes from the back of the yard to the front.
  const order = state.poops.map((one) => ({ ...one })).sort((a, b) => a.y - b.y);
  await t.clearSounds();
  await t.page.evaluate(() => { window.spokenLog.length = 0; });
  await t.press(4, down);
  let finger = down;
  const passes = [];
  for (const one of order) {
    const next = fingerFor(one);
    await t.glide(4, t.line(finger, next, 14), 16);
    finger = next;
    await wait(80);
    const value = await t.debug();
    passes.push(value.poopCare.scooped);
    // The pan stays where it was under the finger.
    const expected = { x: finger.x - value.origin.left + offset.x, y: finger.y - value.origin.top + offset.y };
    assert.ok(Math.hypot(pan(value).x - expected.x, pan(value).y - expected.y) < 3, `the scooper stays under the finger (${JSON.stringify(pan(value))} vs ${JSON.stringify(expected)})`);
    assert.equal(value.scooper.mode, "held");
  }
  // (A poop on the way to the next may be scooped early.)
  passes.forEach((count, k) => assert.ok(count >= Math.min(k + 1, 3) && count <= 3, `it scoops each it passes over, three at most: ${passes}`));
  state = await t.until("three in the pan", (value) => value.scooper.load === 3, 1000);
  assert.equal(state.poops.length, 1, "the fourth stays on the grass");
  assert.equal((await t.sounds()).filter((one) => one === "puppy.scrape").length, 3, "a scrape for each");
  assert.ok(state.log.includes("scooper full"), "full, asked for more");
  await t.page.waitForFunction(() => window.spokenLog.some((line) => /audio\/puppy\/trash-\d\.mp3/.test(line)), null, { timeout: 2000 });
  const canAt = t.at(state, state.rects.can.x, state.rects.can.y);
  await t.glide(4, t.line(finger, canAt, 14), 16);
  await t.until("the lid opens for it", (value) => value.can.open > 0.3, 1500);
  await t.lift(4);
  await t.clearSounds();
  state = await t.until("it tips them in", (value) => value.scooper.mode === "dump" && value.can.falling > 0, 2000);
  state = await t.until("in the trash, and back by the can", (value) => value.poopCare.scooped === 0 && value.scooper.mode === "rest", 4000);
  assert.ok((await t.sounds()).includes("puppy.trash"), "they thud in and the lid shuts");
  assert.ok(state.can.open < 0.05, "the lid is shut");
  let kept = await saved(t);
  assert.deepEqual([kept.poops.length, kept.scooped], [1, 0], "saved");

  // Let go away from the can, it goes back to the can, still holding what
  // it scooped, and that is still there after a reload.
  held = await scooperGrip(t);
  state = held.state;
  const last = state.poops[0];
  const lastDown = t.at(state, held.point.x, held.point.y);
  const lastOffset = { x: state.scooper.x - held.point.x, y: state.scooper.y - held.point.y };
  const lastAt = t.at(state, last.x - lastOffset.x, last.y - lastOffset.y);
  await t.press(5, lastDown);
  await t.glide(5, t.line(lastDown, lastAt, 16), 16);
  await t.glide(5, t.line(lastAt, { x: lastAt.x + 40, y: lastAt.y + 40 }, 4), 16);
  await t.lift(5);
  state = await t.until("back by the can, holding it", (value) => value.scooper.mode === "rest" && value.scooper.load === 1, 2000);
  assert.equal(state.poops.length, 0);
  await t.page.reload();
  await t.page.locator(".tile").first().waitFor();
  await t.wake();
  await t.open("puppy");
  await t.spySpeech();
  state = await t.until("back after the reload", (value) => value.scooper?.mode === "rest", 3000);
  assert.deepEqual([state.poops.length, state.poopCare.scooped, state.scooper.load, state.scooper.mode], [0, 1, 1, "rest"], "the full scooper comes back");
  // The can's lid lifts now and then as a hint.
  await t.until("the can calls", (value) => value.can.open > 0.2, 7000);

  // Tapped: a poop sends the scooper for it, the can sends it to tip them
  // in, and a clean yard is cheered.
  await t.page.evaluate(() => petBoards.puppy.check("poops", 2));
  await wait(200);
  state = await t.debug();
  await t.page.evaluate(() => { window.spokenLog.length = 0; });
  for (const one of state.poops) await tapPoop(t, one);
  state = await t.until("it fetches both", (value) => value.poopCare.scooped === 3 && value.poops.length === 0 && value.scooper.mode === "rest" && value.scooper.flying === 0, 5000);
  assert.equal(state.scooper.load, 3);
  await tapCan(t);
  state = await t.until("into the trash", (value) => value.poopCare.scooped === 0 && value.scooper.mode === "rest", 5000);
  assert.ok(state.log.includes("yard clean"), "the yard is clean");
  await t.page.waitForFunction(() => window.spokenLog.some((line) => /audio\/puppy\/tidy-\d\.mp3/.test(line)), null, { timeout: 2000 });
  kept = await saved(t);
  assert.ok(kept.cleanedAt > Date.now() - 10000, "saved as clean");
  // The scooper rests with nothing waiting: no hint.
  await wait(1500);
  assert.equal((await t.debug()).scooper.lift, 0, "no hint with the yard clean");
  // A tap on the full scooper sends it to the can; with four poops it
  // fetches three and the can calls for the rest.
  await t.page.evaluate(() => petBoards.puppy.check("poops", 4));
  await wait(200);
  state = await t.debug();
  for (const one of state.poops) await tapPoop(t, one);
  state = await t.until("three fetched", (value) => value.poopCare.scooped === 3 && value.scooper.mode === "rest" && value.scooper.flying === 0, 6000);
  assert.equal(state.poops.length, 1, "the fourth waits");
  assert.ok(state.log.includes("scooper full"));
  await tapScooper(t);
  state = await t.until("a tap on the full scooper empties it", (value) => value.poopCare.scooped === 0 && value.scooper.mode === "rest", 5000);

  // In the middle of tipping them in, the tab is left: they are in the
  // trash, and the scooper is back by the can.
  state = await t.debug();
  await tapPoop(t, state.poops[0]);
  await t.until("fetched", (value) => value.poopCare.scooped === 1 && value.scooper.mode === "rest", 4000);
  await tapCan(t);
  await t.until("tipping", (value) => value.scooper.mode === "dump", 3000);
  await t.open("turtle");
  await t.open("puppy");
  state = await t.debug();
  assert.deepEqual([state.poopCare.scooped, state.scooper.mode, state.scooper.load, state.can.open], [0, "rest", 0, 0], "finished at once on leaving");
  assert.equal((await saved(t)).scooped, 0);

  // In a game the scooper stays put.
  await t.page.evaluate(() => petBoards.puppy.check("poops", 1));
  await t.page.evaluate(() => petBoards.puppy.action("game"));
  await wait(200);
  state = await t.debug();
  const gameGrip = t.at(state, state.rects.scooper.x, state.rects.scooper.y);
  await t.press(6, gameGrip);
  await t.glide(6, t.line(gameGrip, { x: gameGrip.x + 120, y: gameGrip.y + 160 }, 10), 16);
  await t.lift(6);
  state = await t.debug();
  assert.equal(state.scooper.mode, "rest", "not picked up in a game");
  assert.ok(!state.log.includes("scooper up"), "not taken hold of in a game");
  assert.deepEqual(t.errors, []);
  await t.context.close();

  // Poops go where they can be seen and tapped: not behind the puppy or
  // under the ball where they are. One in front of the ball is tapped, not
  // the ball; one under the ball is the ball's; one behind the puppy can be
  // tapped once it moves off.
  const k = await openPets(browser, KIOSK, "puppy");
  await wait(1500);
  const { picks, rects, ball } = await k.page.evaluate(() => {
    const board = petBoards.puppy;
    const at = board.debug();
    return { picks: board.check("poop-spots", 60), rects: at.rects, ball: at.ball };
  });
  const L = (await k.debug()).geo.unit;
  const inOval = (x, y, r) => ((x - r.x) / r.rx) ** 2 + ((y - r.y) / r.ry) ** 2 <= 1;
  for (const pick of picks) {
    assert.ok(!inOval(pick.x, pick.y - L * 0.04, rects.puppy), `not behind the puppy ${JSON.stringify({ pick, puppy: rects.puppy })}`);
    assert.ok(Math.hypot(pick.x - rects.ball.x, pick.y - L * 0.04 - rects.ball.y) > rects.ball.r, `not under the ball ${JSON.stringify({ pick, ball: rects.ball })}`);
    assert.ok(!inOval(pick.x, pick.y - L * 0.06, rects.bowl), `not in the bowl ${JSON.stringify({ pick, bowl: rects.bowl })}`);
  }
  const hitAt = (x, y) => k.page.evaluate(([px, py]) => petBoards.puppy.check("hit", px, py), [x, y]);
  const putAt = (x, y) => k.page.evaluate(([px, py]) => petBoards.puppy.check("poop-at", px, py), [x, y]);
  const front = await putAt(ball.x, ball.y + L * 0.1);
  state = await k.debug();
  const frontAt = state.rects.poops[front];
  assert.ok(Math.hypot(frontAt.x - state.rects.ball.x, frontAt.y - state.rects.ball.y) < state.rects.ball.r, "the poop is within the ball's reach");
  assert.deepEqual(await hitAt(frontAt.x, frontAt.y), { id: "poop", index: front }, "a poop in front of the ball is the poop's");
  await k.tap(k.at(state, frontAt.x, frontAt.y));
  state = await k.until("fetched, the ball left alone", (value) => value.poopCare.scooped === 1 && value.scooper.mode === "rest" && value.scooper.flying === 0, 4000);
  assert.ok(Math.hypot(state.ball.x - ball.x, state.ball.y - ball.y) < 1 && !state.ball.moving, "the ball is not kicked");
  const under = await putAt(ball.x, ball.y - L * 0.1);
  state = await k.debug();
  assert.equal((await hitAt(state.rects.poops[under].x, state.rects.poops[under].y))?.id, "ball", "a poop under the ball is the ball's");
  const pup = state.puppy;
  const behind = await putAt(pup.x, pup.y - L * 0.05);
  state = await k.debug();
  assert.equal((await hitAt(state.rects.poops[behind].x, state.rects.poops[behind].y))?.id, "puppy", "a poop behind the puppy is the puppy's");
  await tapPoop(k, state.poops[behind]);
  await k.until("reached once the puppy moves off", (value) => value.poopCare.scooped === 2, 4000);
  assert.deepEqual(k.errors, []);
  await k.context.close();

  // On every screen: the can and the scooper in the stage and clear of the
  // game's button, and a yardful laid out.
  for (const viewport of VIEWPORTS) {
    const v = await openPets(browser, viewport, "puppy");
    await v.page.evaluate(() => petBoards.puppy.check("poops", 8));
    await wait(300);
    const value = await v.debug();
    const label = `${viewport.label}`;
    assert.deepEqual(await v.page.evaluate(() => petBoards.puppy.check("poop-art")), [], `${label}: nothing cut off`);
    await v.assertArt(`${label} poops`);
    await assertPoopsLaidOut(v, label, value);
    const boxes = await v.page.evaluate(() => {
      const box = (element) => { const r = element.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom }; };
      const screen = document.getElementById("puppy-screen");
      return {
        stage: box(screen.querySelector(".pet-stage")),
        game: box(screen.querySelector(".pet-game")),
        can: box(screen.querySelector(".pet-sprite.trash-can")),
        scooper: box(screen.querySelector(".pet-sprite.scooper")),
      };
    });
    // What is inked of each, on the page.
    const inked = await v.page.evaluate(() => Object.fromEntries(["trash-can", "scooper"].map((name) => {
      const canvas = document.querySelector(`#puppy-screen .pet-sprite.${name}`);
      const r = canvas.getBoundingClientRect();
      const data = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
      let left = Infinity; let right = -Infinity; let top = Infinity; let bottom = -Infinity;
      for (let k = 3; k < data.length; k += 4) {
        if (data[k] < 24) continue;
        const x = ((k - 3) / 4) % canvas.width;
        const y = Math.floor((k - 3) / 4 / canvas.width);
        left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y);
      }
      const sx = r.width / canvas.width;
      const sy = r.height / canvas.height;
      return [name, { left: r.left + left * sx, right: r.left + (right + 1) * sx, top: r.top + top * sy, bottom: r.top + (bottom + 1) * sy }];
    })));
    for (const [name, box] of Object.entries(inked)) {
      assert.ok(box.left >= boxes.stage.left && box.right <= boxes.stage.right && box.top >= boxes.stage.top && box.bottom <= boxes.stage.bottom, `${label}: the ${name} is on the stage ${JSON.stringify(box)} ${JSON.stringify(boxes.stage)}`);
      const clear = box.right <= boxes.game.left || box.left >= boxes.game.right || box.bottom <= boxes.game.top || box.top >= boxes.game.bottom;
      assert.ok(clear, `${label}: the ${name} is clear of the game's button`);
    }
    assert.deepEqual(v.errors, []);
    await v.context.close();
  }
}

(async () => {
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || "chrome" });
  try {
    if (runs("layout")) await checkLayout(browser);
    if (runs("horse")) await checkHorse(browser);
    if (runs("horse-sleep")) await checkHorseSleep(browser);
    if (runs("trail")) await checkTrail(browser);
    if (runs("layers")) await checkLayers(browser);
    if (runs("barn")) await checkBarn(browser);
    if (runs("stalls")) await checkStalls(browser);
    if (runs("hay")) await checkHay(browser);
    if (runs("song")) await checkSong(browser);
    if (runs("horse-fit")) await checkHorseFit(browser);
    if (runs("puppy")) await checkPuppy(browser);
    if (runs("doghouse")) await checkDogHouse(browser);
    if (runs("turtle")) await checkTurtle(browser);
    if (runs("swim")) await checkSwim(browser);
    if (runs("frog")) await checkFrog(browser);
    if (runs("care")) await checkCare(browser);
    if (runs("games")) await checkGames(browser);
    if (runs("bones")) await checkBones(browser);
    if (runs("bone-spots")) await checkBoneSpots(browser);
    if (runs("bowl")) await checkBowl(browser);
    if (runs("poop")) await checkPoops(browser);
    if (runs("markings")) await checkMarkings(browser);
    if (runs("hose")) await checkHose(browser);
    if (runs("hose-fit")) await checkHoseFit(browser);
    if (runs("kittens")) await checkKittens(browser);
    if (runs("yarn")) await checkYarn(browser);
    if (runs("leaps")) await checkLeaps(browser);
    if (runs("winter")) await checkWinter(browser);
    if (runs("festive")) await checkFestive(browser);
    if (runs("gifts")) await checkGifts(browser);
    if (runs("fingers")) await checkFingers(browser);
    if (runs("life")) await checkLife(browser);
    if (runs("recordings")) await checkRecordings(browser);
    if (runs("paint")) await checkPaint(browser);
    console.log("pets: all checks passed");
  } catch (error) {
    // Said before Chrome closes, which can hang.
    console.error(error);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
